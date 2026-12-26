import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppState,
  Campaign,
  Contact,
  EmailTemplate,
  Settings,
  ToastItem,
  ToastTone,
} from '../types';
import { buildInitialState } from '../data/seed';
import { duplicateCampaignSource } from '../lib/campaigns';
import { makeId } from '../lib/utils';
import { ToastViewport } from '../components/ToastViewport';

const STORAGE_KEY = 'fieldnote.campaign-studio.v1';

function loadInitialState(): AppState {
  const base = buildInitialState();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.campaigns) || !Array.isArray(parsed.contacts)) return base;
    const storedTemplates = Array.isArray(parsed.templates) ? parsed.templates : [];
    const templates = base.templates.map((template) => {
      const stored = storedTemplates.find((item) => item.id === template.id);
      return stored ? { ...template, ...stored, content: { ...template.content, ...stored.content } } : template;
    });
    storedTemplates.forEach((stored) => {
      if (!templates.some((template) => template.id === stored.id)) templates.push(stored);
    });
    return {
      campaigns: parsed.campaigns,
      contacts: parsed.contacts,
      templates,
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return base;
  }
}

interface AppContextValue extends AppState {
  saveCampaign: (campaign: Campaign) => void;
  duplicateCampaign: (id: string) => Campaign | null;
  deleteCampaign: (id: string) => void;
  addContact: (contact: Contact) => void;
  updateContact: (contact: Contact) => void;
  deleteContact: (id: string) => void;
  saveTemplate: (template: EmailTemplate) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetDemoData: () => void;
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can fail in private modes or when the quota is full.
    }
  }, [state]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = makeId('toast');
      setToasts((previous) => [...previous.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
        timers.current.delete(id);
      }, 4200);
      timers.current.set(id, timer);
    },
    [],
  );

  const saveCampaign = useCallback((campaign: Campaign) => {
    const stamped = { ...campaign, updatedAt: new Date().toISOString() };
    setState((previous) => {
      const exists = previous.campaigns.some((item) => item.id === stamped.id);
      return {
        ...previous,
        campaigns: exists
          ? previous.campaigns.map((item) => (item.id === stamped.id ? stamped : item))
          : [stamped, ...previous.campaigns],
      };
    });
  }, []);

  const duplicateCampaign = useCallback(
    (id: string): Campaign | null => {
      const source = state.campaigns.find((campaign) => campaign.id === id);
      if (!source) return null;
      const copy = duplicateCampaignSource(source);
      setState((previous) => ({ ...previous, campaigns: [copy, ...previous.campaigns] }));
      return copy;
    },
    [state.campaigns],
  );

  const deleteCampaign = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      campaigns: previous.campaigns.filter((campaign) => campaign.id !== id),
    }));
  }, []);

  const addContact = useCallback((contact: Contact) => {
    setState((previous) => ({ ...previous, contacts: [contact, ...previous.contacts] }));
  }, []);

  const updateContact = useCallback((contact: Contact) => {
    setState((previous) => ({
      ...previous,
      contacts: previous.contacts.map((item) => (item.id === contact.id ? contact : item)),
    }));
  }, []);

  const deleteContact = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      contacts: previous.contacts.filter((contact) => contact.id !== id),
    }));
  }, []);

  const saveTemplate = useCallback((template: EmailTemplate) => {
    setState((previous) => ({
      ...previous,
      templates: previous.templates.map((item) => (item.id === template.id ? template : item)),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(buildInitialState());
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      saveCampaign,
      duplicateCampaign,
      deleteCampaign,
      addContact,
      updateContact,
      deleteContact,
      saveTemplate,
      updateSettings,
      resetDemoData,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      state,
      saveCampaign,
      duplicateCampaign,
      deleteCampaign,
      addContact,
      updateContact,
      deleteContact,
      saveTemplate,
      updateSettings,
      resetDemoData,
      toasts,
      showToast,
      dismissToast,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
