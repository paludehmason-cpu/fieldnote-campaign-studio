import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Palette,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { ConfirmDialog } from '../components/Modal';
import { BrandMark, PageHeader } from '../components/ui';
import { useApp } from '../context/AppContext';
import { ACCENT_SWATCHES, DEFAULT_SETTINGS } from '../lib/catalog';
import { cn } from '../lib/utils';
import type { Settings as SettingsType } from '../types';

export function Settings() {
  const { settings, updateSettings, resetDemoData, showToast } = useApp();
  const [draft, setDraft] = useState<SettingsType>(() => ({ ...settings }));
  const [resetOpen, setResetOpen] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const accent = /^#[0-9a-fA-F]{6}$/.test(draft.accentColor) ? draft.accentColor : '#3F624C';

  const update = <K extends keyof SettingsType>(key: K, value: SettingsType[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const handleSave = () => {
    if (!dirty) return;
    updateSettings(draft);
    showToast('Workspace settings saved.');
  };

  const handleDiscard = () => {
    setDraft({ ...settings });
    showToast('Unsaved setting changes discarded.', 'info');
  };

  const handleReset = () => {
    resetDemoData();
    setDraft({ ...DEFAULT_SETTINGS });
    setResetOpen(false);
    showToast('Demo workspace restored with fresh sample data.');
  };

  const brandInitial = draft.brandName.trim().charAt(0).toUpperCase() || 'F';

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        subtitle="Manage your workspace profile, default sender details, and demo data. Everything stays in this browser."
        actions={
          <>
            {dirty ? (
              <button type="button" className="btn btn-ghost" onClick={handleDiscard}>
                Discard
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!dirty}
            >
              <Save size={16} aria-hidden="true" />
              Save changes
            </button>
          </>
        }
      />

      <div className="settings-layout">
        <div className="settings-main">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Workspace profile</h2>
                <p className="card-subtitle">
                  Names and details used across this workspace and on exported campaigns.
                </p>
              </div>
              {dirty ? (
                <span className="unsaved-pill">Unsaved changes</span>
              ) : (
                <span className="saved-pill">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Saved
                </span>
              )}
            </div>
            <div className="settings-form">
              <div className="field-row">
                <div className="field">
                  <label htmlFor="settings-owner">Your name</label>
                  <input
                    id="settings-owner"
                    className="input"
                    value={draft.ownerName}
                    onChange={(event) => update('ownerName', event.target.value)}
                    placeholder="e.g. Maya Chen"
                  />
                  <p className="field-hint">Used for the dashboard greeting.</p>
                </div>
                <div className="field">
                  <label htmlFor="settings-workspace">Workspace name</label>
                  <input
                    id="settings-workspace"
                    className="input"
                    value={draft.workspaceName}
                    onChange={(event) => update('workspaceName', event.target.value)}
                    placeholder="e.g. Fern & Field Coffee Roasters"
                  />
                  <p className="field-hint">Shown in the sidebar.</p>
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="settings-brand">Brand name</label>
                  <input
                    id="settings-brand"
                    className="input"
                    value={draft.brandName}
                    onChange={(event) => update('brandName', event.target.value)}
                    placeholder="e.g. Fern & Field"
                  />
                  <p className="field-hint">Appears in email headers, previews, and exports.</p>
                </div>
                <div className="field">
                  <label htmlFor="settings-address">Mailing address</label>
                  <input
                    id="settings-address"
                    className="input"
                    value={draft.mailingAddress}
                    onChange={(event) => update('mailingAddress', event.target.value)}
                    placeholder="Street, city, state, ZIP"
                  />
                  <p className="field-hint">Shown in the email footer and print summary.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Default sender</h2>
                <p className="card-subtitle">
                  Used in campaign previews, print summaries, and exported content. No emails are
                  sent from this workspace.
                </p>
              </div>
            </div>
            <div className="settings-form">
              <div className="field-row">
                <div className="field">
                  <label htmlFor="settings-from-name">From name</label>
                  <input
                    id="settings-from-name"
                    className="input"
                    value={draft.fromName}
                    onChange={(event) => update('fromName', event.target.value)}
                    placeholder="Maya at Fern & Field"
                  />
                </div>
                <div className="field">
                  <label htmlFor="settings-from-email">From email</label>
                  <input
                    id="settings-from-email"
                    type="email"
                    className="input"
                    value={draft.fromEmail}
                    onChange={(event) => update('fromEmail', event.target.value)}
                    placeholder="hello@yourbusiness.com"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="settings-reply-to">Reply-to email</label>
                <input
                  id="settings-reply-to"
                  type="email"
                  className="input"
                  value={draft.replyTo}
                  onChange={(event) => update('replyTo', event.target.value)}
                  placeholder="reply@yourbusiness.com"
                />
                <p className="field-hint">
                  A placeholder for your sending tool later. Fieldnote never contacts this address.
                </p>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Email defaults</h2>
                <p className="card-subtitle">
                  Applied when you start a new blank campaign. Existing campaigns keep their own
                  design and footer.
                </p>
              </div>
            </div>
            <div className="settings-form">
              <div className="field">
                <span className="field-label">Default accent color</span>
                <div className="swatch-row">
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      className={cn(
                        'swatch',
                        draft.accentColor.toLowerCase() === swatch.value.toLowerCase() &&
                          'is-selected',
                      )}
                      style={{ backgroundColor: swatch.value }}
                      onClick={() => update('accentColor', swatch.value)}
                      aria-label={`${swatch.name} accent color`}
                      aria-pressed={draft.accentColor.toLowerCase() === swatch.value.toLowerCase()}
                      title={swatch.name}
                    />
                  ))}
                  <label className="swatch-custom" title="Custom color">
                    <input
                      type="color"
                      value={accent}
                      onChange={(event) => update('accentColor', event.target.value)}
                      aria-label="Custom accent color"
                    />
                    <Palette size={15} aria-hidden="true" />
                  </label>
                </div>
              </div>
              <div className="field">
                <label htmlFor="settings-footer">Default footer note</label>
                <textarea
                  id="settings-footer"
                  className="textarea"
                  rows={3}
                  value={draft.defaultFooterNote}
                  onChange={(event) => update('defaultFooterNote', event.target.value)}
                  placeholder="Tell readers why they received this email and how to unsubscribe."
                />
                <p className="field-hint">
                  Use <code>{'{{first_name}}'}</code> anywhere in campaign copy to insert a
                  contact&rsquo;s first name. Previews replace it with “Maya”.
                </p>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Data &amp; demo workspace</h2>
                <p className="card-subtitle">
                  Campaigns, contacts, templates, and settings are saved in this browser&rsquo;s
                  local storage. Nothing leaves this device.
                </p>
              </div>
            </div>
            <div className="reset-row">
              <div className="reset-copy">
                <p>
                  <strong>Reset demo workspace</strong>
                </p>
                <p className="muted-copy">
                  Replaces everything with fresh sample data: sample campaigns, contacts,
                  templates, and workspace settings. This cannot be undone.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => setResetOpen(true)}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reset demo data
              </button>
            </div>
          </section>
        </div>

        <aside className="settings-side">
          <section className="card brand-preview-card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Brand preview</h2>
                <p className="card-subtitle">A quick look at your current settings.</p>
              </div>
            </div>
            <div className="brand-preview">
              <div className="brand-preview-top">
                <BrandMark size={42} />
                <div>
                  <div className="brand-preview-name">{draft.brandName || 'Your brand'}</div>
                  <div className="brand-preview-workspace">
                    {draft.workspaceName || 'Your workspace'}
                  </div>
                </div>
              </div>
              <div className="brand-preview-email">
                <span className="brand-preview-avatar" style={{ backgroundColor: accent }}>
                  {brandInitial}
                </span>
                <div className="brand-preview-sender">
                  <strong>{draft.fromName || draft.brandName || 'Your sender name'}</strong>
                  <span>{draft.fromEmail || 'hello@example.com'}</span>
                </div>
              </div>
              <div className="brand-preview-accent" style={{ backgroundColor: accent }} />
              <p className="brand-preview-footer">
                {draft.defaultFooterNote || 'Your default footer note appears here.'}
              </p>
              <p className="brand-preview-address">
                {draft.mailingAddress || 'Your mailing address appears here.'}
              </p>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Connected services</h2>
                <p className="card-subtitle">This workspace runs in local demo mode.</p>
              </div>
            </div>
            <ul className="integration-list">
              <li>
                <span className="integration-icon" aria-hidden="true">
                  <Send size={16} />
                </span>
                <div className="integration-text">
                  <strong>Email delivery</strong>
                  <span>Export HTML or plain text, then send from your own tool.</span>
                </div>
                <span className="chip chip-muted">Not connected</span>
              </li>
              <li>
                <span className="integration-icon" aria-hidden="true">
                  <Database size={16} />
                </span>
                <div className="integration-text">
                  <strong>Contact sync</strong>
                  <span>Contacts live in this browser only. No external database is used.</span>
                </div>
                <span className="chip chip-muted">Not connected</span>
              </li>
              <li>
                <span className="integration-icon" aria-hidden="true">
                  <BarChart3 size={16} />
                </span>
                <div className="integration-text">
                  <strong>Performance data</strong>
                  <span>Analytics use clearly labeled sample results until a tool is connected.</span>
                </div>
                <span className="chip chip-muted">Not connected</span>
              </li>
            </ul>
            <p className="settings-note">
              The app is split into modules for campaigns, audiences, templates, writing, and
              exports, so delivery or analytics services can be added later without changing how
              you plan campaigns.
            </p>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset demo workspace?"
        description={
          <>
            This replaces all campaigns, contacts, templates, and settings with the original demo
            content. Any campaigns or changes you made in this browser will be lost.
          </>
        }
        confirmLabel="Reset demo data"
        tone="danger"
        onCancel={() => setResetOpen(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}
