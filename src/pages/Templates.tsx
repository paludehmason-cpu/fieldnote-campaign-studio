import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FilePlus2,
  Info,
  Palette,
  RotateCcw,
  Save,
} from 'lucide-react';
import { EmailPreview, type PreviewDevice } from '../components/EmailPreview';
import { ImagePicker } from '../components/ImagePicker';
import { Modal } from '../components/Modal';
import {
  ObjectiveIcon,
  PageHeader,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { ACCENT_SWATCHES, TEMPLATE_CATEGORIES, objectiveMeta } from '../lib/catalog';
import { campaignFromTemplate } from '../lib/campaigns';
import { cn } from '../lib/utils';
import { getDefaultTemplate, cloneTemplate } from '../data/templates';
import type { CampaignContent, EmailTemplate, TemplateCategory } from '../types';

type FilterValue = 'All' | TemplateCategory;

const FILTERS: FilterValue[] = ['All', ...TEMPLATE_CATEGORIES];

export function Templates() {
  const { templates, settings } = useApp();
  const [filter, setFilter] = useState<FilterValue>('All');
  const [customizingId, setCustomizingId] = useState<string | null>(null);

  const visible = useMemo(
    () => (filter === 'All' ? templates : templates.filter((template) => template.category === filter)),
    [templates, filter],
  );

  const selected = templates.find((template) => template.id === customizingId) ?? null;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Library"
        title="Template library"
        subtitle="Start from a proven structure. Preview and customize any template, then turn it into a campaign draft."
        actions={
          <span className="count-pill count-pill-large">{templates.length} templates</span>
        }
      />

      <div className="filter-bar" role="group" aria-label="Filter templates by category">
        {FILTERS.map((item) => {
          const count =
            item === 'All'
              ? templates.length
              : templates.filter((template) => template.category === item).length;
          return (
            <button
              key={item}
              type="button"
              className={cn('filter-chip', filter === item && 'is-active')}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
              <span className="filter-count">{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length > 0 ? (
        <div className="template-grid">
          {visible.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              brandName={settings.brandName}
              onOpen={() => setCustomizingId(template.id)}
            />
          ))}
        </div>
      ) : (
        <div className="card card-pad">
          <p className="muted-copy">No templates match this category yet.</p>
        </div>
      )}

      <div className="info-note">
        <span className="info-note-icon" aria-hidden="true">
          <Info size={17} />
        </span>
        <p>
          Templates are ready to edit. Changes stay in this browser, and “Use template” always
          creates a draft campaign — nothing is sent automatically.
        </p>
      </div>

      {selected ? (
        <TemplateCustomizer
          key={selected.id}
          template={selected}
          onClose={() => setCustomizingId(null)}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Template card                                                       */
/* ------------------------------------------------------------------ */

function TemplateThumbnail({
  template,
  brandName,
}: {
  template: EmailTemplate;
  brandName: string;
}) {
  const c = template.content;
  const style = { '--tpl-accent': c.accentColor || '#3F624C' } as CSSProperties;
  return (
    <div className="template-thumb-inner" style={style} aria-hidden="true">
      <div className="tpl-mini-head">
        <span className="tpl-mini-logo">{brandName.charAt(0).toUpperCase() || 'F'}</span>
        <span className="tpl-mini-brand">{brandName}</span>
      </div>
      {c.imageUrl ? (
        <div className="tpl-mini-hero">
          <img src={c.imageUrl} alt="" loading="lazy" />
        </div>
      ) : (
        <div className="tpl-mini-hero tpl-mini-hero-empty" />
      )}
      <div className="tpl-mini-body">
        {c.eyebrow ? <div className="tpl-mini-eyebrow">{c.eyebrow}</div> : null}
        <div className="tpl-mini-headline">{c.headline || template.name}</div>
        <div className="tpl-mini-lines">
          <i />
          <i />
          <i className="is-short" />
        </div>
        {c.ctaLabel ? <span className="tpl-mini-cta">{c.ctaLabel}</span> : null}
      </div>
    </div>
  );
}

function TemplateCard({
  template,
  brandName,
  onOpen,
}: {
  template: EmailTemplate;
  brandName: string;
  onOpen: () => void;
}) {
  const objective = objectiveMeta(template.objective);
  return (
    <article className="template-card">
      <button
        type="button"
        className="template-thumb"
        onClick={onOpen}
        aria-label={`Preview and customize ${template.name}`}
      >
        <TemplateThumbnail template={template} brandName={brandName} />
        <span className="template-thumb-hover">Preview &amp; customize</span>
      </button>
      <div className="template-card-body">
        <div className="template-card-meta">
          <span className="chip chip-soft">{template.category}</span>
          <span className="template-objective">
            <ObjectiveIcon objective={template.objective} size={13} />
            {objective.label}
          </span>
        </div>
        <h3 className="template-card-title">{template.name}</h3>
        <p className="template-card-desc">{template.description}</p>
        <button type="button" className="template-card-action" onClick={onOpen}>
          Preview &amp; customize
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Customizer                                                          */
/* ------------------------------------------------------------------ */

function TemplateCustomizer({
  template,
  onClose,
}: {
  template: EmailTemplate;
  onClose: () => void;
}) {
  const { settings, saveTemplate, saveCampaign, showToast } = useApp();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<EmailTemplate>(() => cloneTemplate(template));
  const [device, setDevice] = useState<PreviewDevice>('desktop');

  const dirty = JSON.stringify(draft) !== JSON.stringify(template);
  const defaultTemplate = getDefaultTemplate(template.id);
  const isDefaultCopy = defaultTemplate
    ? JSON.stringify(draft.content) === JSON.stringify(defaultTemplate.content) &&
      draft.subject === defaultTemplate.subject &&
      draft.preheader === defaultTemplate.preheader
    : false;

  const updateContent = (patch: Partial<CampaignContent>) => {
    setDraft((previous) => ({ ...previous, content: { ...previous.content, ...patch } }));
  };

  const restoreDefault = () => {
    if (!defaultTemplate) {
      showToast('No original copy is available for this template.', 'error');
      return;
    }
    setDraft(cloneTemplate(defaultTemplate));
    showToast('Original template copy restored. Save to keep it in your library.', 'info');
  };

  const handleSave = () => {
    if (!dirty) return;
    saveTemplate(cloneTemplate(draft));
    showToast(`"${draft.name}" saved to your library.`);
  };

  const handleUse = () => {
    const campaign = campaignFromTemplate(cloneTemplate(draft), settings);
    saveCampaign(campaign);
    onClose();
    showToast(`Draft created from "${draft.name}".`);
    navigate(`/campaigns/${campaign.id}/edit`);
  };

  const accent = /^#[0-9a-fA-F]{6}$/.test(draft.content.accentColor)
    ? draft.content.accentColor
    : '#3F624C';

  return (
    <Modal
      open
      onClose={onClose}
      title="Customize template"
      subtitle="Edit the copy and design, save it for reuse, or create a campaign draft with your current edits."
      size="xl"
      className="customizer-modal"
      bodyClassName="customizer-body"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={restoreDefault}
            disabled={isDefaultCopy}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Restore original
          </button>
          <div className="modal-foot-group">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSave}
              disabled={!dirty}
            >
              <Save size={16} aria-hidden="true" />
              {dirty ? 'Save to library' : 'Saved to library'}
            </button>
            <button type="button" className="btn btn-primary" onClick={handleUse}>
              <FilePlus2 size={16} aria-hidden="true" />
              Use template
            </button>
          </div>
        </>
      }
    >
      <div className="customizer-layout">
        <div className="customizer-form">
          <div className="customizer-form-inner">
            <section className="form-section">
              <h3 className="form-section-title">Template details</h3>
              <div className="field">
                <label htmlFor="tpl-name">Template name</label>
                <input
                  id="tpl-name"
                  className="input"
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, name: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-subject">Subject line</label>
                <input
                  id="tpl-subject"
                  className="input"
                  value={draft.subject}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, subject: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-preheader">Preview text</label>
                <input
                  id="tpl-preheader"
                  className="input"
                  value={draft.preheader}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, preheader: event.target.value }))
                  }
                />
              </div>
            </section>

            <section className="form-section">
              <h3 className="form-section-title">Email copy</h3>
              <div className="field">
                <label htmlFor="tpl-eyebrow">Eyebrow</label>
                <input
                  id="tpl-eyebrow"
                  className="input"
                  value={draft.content.eyebrow}
                  onChange={(event) => updateContent({ eyebrow: event.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-headline">Headline</label>
                <input
                  id="tpl-headline"
                  className="input"
                  value={draft.content.headline}
                  onChange={(event) => updateContent({ headline: event.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-body">Body</label>
                <textarea
                  id="tpl-body"
                  className="textarea textarea-tall"
                  value={draft.content.body}
                  onChange={(event) => updateContent({ body: event.target.value })}
                />
                <p className="field-hint">
                  Use blank lines for paragraphs and start lines with • for bullet points.
                </p>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="tpl-cta">Button label</label>
                  <input
                    id="tpl-cta"
                    className="input"
                    value={draft.content.ctaLabel}
                    onChange={(event) => updateContent({ ctaLabel: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="tpl-cta-url">Button link</label>
                  <input
                    id="tpl-cta-url"
                    className="input"
                    value={draft.content.ctaUrl}
                    onChange={(event) => updateContent({ ctaUrl: event.target.value })}
                    placeholder="https://"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="tpl-secondary-heading">Secondary heading</label>
                <input
                  id="tpl-secondary-heading"
                  className="input"
                  value={draft.content.secondaryHeading}
                  onChange={(event) => updateContent({ secondaryHeading: event.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-secondary-body">Secondary text</label>
                <textarea
                  id="tpl-secondary-body"
                  className="textarea"
                  rows={3}
                  value={draft.content.secondaryBody}
                  onChange={(event) => updateContent({ secondaryBody: event.target.value })}
                />
              </div>
            </section>

            <section className="form-section">
              <h3 className="form-section-title">Image &amp; color</h3>
              <div className="field">
                <span className="field-label">Built-in images</span>
                <ImagePicker
                  value={draft.content.imageUrl}
                  onSelect={(url, alt) => updateContent({ imageUrl: url, imageAlt: alt })}
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-image-url">Image URL</label>
                <input
                  id="tpl-image-url"
                  className="input"
                  value={draft.content.imageUrl}
                  onChange={(event) => updateContent({ imageUrl: event.target.value })}
                  placeholder="/images/… or https://…"
                />
              </div>
              <div className="field">
                <label htmlFor="tpl-image-alt">Image description (alt text)</label>
                <input
                  id="tpl-image-alt"
                  className="input"
                  value={draft.content.imageAlt}
                  onChange={(event) => updateContent({ imageAlt: event.target.value })}
                />
              </div>
              <div className="field">
                <span className="field-label">Accent color</span>
                <div className="swatch-row">
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      className={cn(
                        'swatch',
                        draft.content.accentColor.toLowerCase() === swatch.value.toLowerCase() &&
                          'is-selected',
                      )}
                      style={{ backgroundColor: swatch.value }}
                      onClick={() => updateContent({ accentColor: swatch.value })}
                      aria-label={`${swatch.name} accent color`}
                      aria-pressed={
                        draft.content.accentColor.toLowerCase() === swatch.value.toLowerCase()
                      }
                      title={swatch.name}
                    />
                  ))}
                  <label className="swatch-custom" title="Custom color">
                    <input
                      type="color"
                      value={accent}
                      onChange={(event) => updateContent({ accentColor: event.target.value })}
                      aria-label="Custom accent color"
                    />
                    <Palette size={15} aria-hidden="true" />
                  </label>
                </div>
              </div>
              <div className="field">
                <label htmlFor="tpl-footer">Footer note</label>
                <textarea
                  id="tpl-footer"
                  className="textarea"
                  rows={3}
                  value={draft.content.footerNote}
                  onChange={(event) => updateContent({ footerNote: event.target.value })}
                />
              </div>
            </section>
          </div>
        </div>

        <div className="customizer-preview">
          <div className="customizer-preview-head">
            <span className="field-label">Live preview</span>
            <div className="segmented" role="group" aria-label="Preview device">
              <button
                type="button"
                className={cn('segmented-btn', device === 'desktop' && 'is-active')}
                aria-pressed={device === 'desktop'}
                onClick={() => setDevice('desktop')}
              >
                Desktop
              </button>
              <button
                type="button"
                className={cn('segmented-btn', device === 'mobile' && 'is-active')}
                aria-pressed={device === 'mobile'}
                onClick={() => setDevice('mobile')}
              >
                Mobile
              </button>
            </div>
          </div>
          <div className={cn('customizer-preview-stage', device === 'mobile' && 'is-mobile')}>
            <EmailPreview
              content={draft.content}
              settings={settings}
              subject={draft.subject}
              preheader={draft.preheader}
              device={device}
              showInboxMeta
            />
          </div>
          <p className="customizer-preview-note">
            <Info size={13} aria-hidden="true" />
            Preview uses sample contact Maya. “Use template” creates a draft campaign with these
            edits.
          </p>
        </div>
      </div>
    </Modal>
  );
}
