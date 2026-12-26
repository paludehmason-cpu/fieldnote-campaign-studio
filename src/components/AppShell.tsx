import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  PencilLine,
  Plus,
  Settings as SettingsIcon,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn, initials } from '../lib/utils';
import { BrandMark } from './ui';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === '/',
  },
  {
    label: 'Create Campaign',
    to: '/campaigns/new',
    icon: PencilLine,
    isActive: (pathname) => pathname.startsWith('/campaigns'),
  },
  {
    label: 'AI Email Writer',
    to: '/writer',
    icon: Sparkles,
    isActive: (pathname) => pathname.startsWith('/writer'),
  },
  {
    label: 'Template Library',
    to: '/templates',
    icon: LayoutTemplate,
    isActive: (pathname) => pathname.startsWith('/templates'),
  },
  {
    label: 'Campaign Calendar',
    to: '/calendar',
    icon: CalendarDays,
    isActive: (pathname) => pathname.startsWith('/calendar'),
  },
  {
    label: 'Contacts & Audiences',
    to: '/contacts',
    icon: Users,
    isActive: (pathname) => pathname.startsWith('/contacts'),
  },
  {
    label: 'Campaign Analytics',
    to: '/analytics',
    icon: BarChart3,
    isActive: (pathname) => pathname.startsWith('/analytics'),
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: SettingsIcon,
    isActive: (pathname) => pathname.startsWith('/settings'),
  },
];

export function AppShell() {
  const { settings } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  const handleNavigate = (to: string, active: boolean) => (
    <Link
      key={to}
      to={to}
      className={cn('nav-link', active && 'is-active')}
      aria-current={active ? 'page' : undefined}
      onClick={() => setMobileOpen(false)}
    >
      <NavIcon item={NAV_ITEMS.find((item) => item.to === to) as NavItem} />
      <span>{NAV_ITEMS.find((item) => item.to === to)?.label}</span>
      {active ? <span className="nav-active-mark" aria-hidden="true" /> : null}
    </Link>
  );

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      {mobileOpen ? (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside className={cn('sidebar', mobileOpen && 'is-open')} aria-label="Primary navigation">
        <div className="sidebar-top">
          <Link to="/" className="sidebar-brand" onClick={() => setMobileOpen(false)}>
            <BrandMark size={38} />
            <span className="sidebar-brand-text">
              <span className="sidebar-brand-name">Fieldnote</span>
              <span className="sidebar-brand-sub">Campaign studio</span>
            </span>
          </Link>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Sections">
          <div className="nav-group-label">Workspace</div>
          {NAV_ITEMS.slice(0, 7).map((item) =>
            handleNavigate(item.to, item.isActive(location.pathname)),
          )}
          <div className="nav-separator" />
          {handleNavigate('/settings', location.pathname.startsWith('/settings'))}
        </nav>

        <div className="sidebar-bottom">
          <Link to="/settings" className="sidebar-workspace" onClick={() => setMobileOpen(false)}>
            <span className="workspace-avatar">{initials(settings.ownerName)}</span>
            <span className="workspace-info">
              <span className="workspace-name">{settings.workspaceName}</span>
              <span className="workspace-meta">Local demo workspace</span>
            </span>
            <ChevronRight size={16} className="workspace-chevron" aria-hidden="true" />
          </Link>
          <p className="sidebar-footnote">Your work is saved in this browser.</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Link to="/" className="mobile-brand" aria-label="Fieldnote home">
            <BrandMark size={30} />
            <span>Fieldnote</span>
          </Link>
          <Link to="/campaigns/new" className="icon-btn mobile-new" aria-label="Create campaign">
            <Plus size={19} aria-hidden="true" />
          </Link>
        </header>

        <main className="page-container" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavIcon({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return <Icon size={18} strokeWidth={1.8} aria-hidden="true" className="nav-icon" />;
}
