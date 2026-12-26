import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Copy,
  Eye,
  FileCode,
  FileText,
  Inbox,
  Maximize2,
  Monitor,
  Palette,
  Printer,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { ActionMenu, type ActionMenuItem } from '../components/ActionMenu';
import { CampaignPreviewModal } from '../components/CampaignPreviewModal';
import { EmailPreview, type PreviewDevice } from '../components/EmailPreview';
import { ImagePicker } from '../components/ImagePicker';
import { ConfirmDialog } from '../components/Modal';
import {
  EmptyState,
  ObjectiveIcon,
  PageHeader,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  ACCENT_SWATCHES,
  OBJECTIVES,
  objectiveMeta,
} from '../lib/catalog';
import { blankCampaign } from '../lib/campaigns';
import { buildEmailHtml, buildPlainText } from '../lib/email';
import {
  cn,
  countAudience,
  downloadFile,
  offsetISO,
  safeParseISO,
  slugify,
  tagOptions,
  wordCount,
} from '../lib/utils';
import {
  CONTACT_CATEGORIES,
  type Audience,
  type Campaign,
  type CampaignContent,
  type CampaignStatus,
  type ContactCategory,
} from '../types';

/* ------------------------------------------------------------------ */
/* Route entry                                                         */
/* ------------------------------------------------------------------ */

export function CampaignEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { campaigns } = useApp();
  const existing = id ? (campaigns.find((campaign) => campaign.id === id) ?? null) : null;
  const dateParam = searchParams.get('date');

  if (id && !existing) {
    return (
      <div className="page-stack">
        <PageHeader
          eyebrow="Campaigns"
          title="Campaign not found"
          subtitle="This campaign may have been deleted or the link may be out of date."
        />
        <div className="card card-pad">
          <EmptyState
            icon={Inbox}
            title="We couldn't find that campaign"
            description="Open your dashboard to see the campaigns that are still in your workspace."
            action={
              <Link to="/" className="btn btn-primary">
                Back to dashboard
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <CampaignEditor
      key={id ?? 'new'}
      existing={existing}
      initialDate={id ? null : dateParam}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function CampaignEditor({
  existing,
  initialDate,
}: {
  existing: Campaign | null;
  initialDate: string | null;
}) {
  const {
    settings,
    contacts,
    saveCampaign,
    duplicateCampaign,
    deleteCampaign,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const isNewRef = useRef(!existing);
  const [savedOnce, setSavedOnce] = useState(Boolean(existing));
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [campaign, setCampaign] = useState<Campaign>(() => {
    if (existing) return existing;
    const validDate =
      initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) && safeParseISO(initialDate)
        ? initialDate
        : offsetISO(7);
    return blankCampaign(settings, { scheduledDate: validDate });
  });

  const commit = (next: Campaign) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setCampaign(stamped);
    saveCampaign(stamped);
    setSavedOnce(true);
    if (isNewRef.current) {
      isNewRef.current = false;
      navigate(`/campaigns/${stamped.id}/edit`, { replace: true });
    }
  };

  const update = (patch: Partial<Campaign>) => commit({ ...campaign, ...patch });
  const updateContent = (patch: Partial<CampaignContent>) =>
    commit({ ...campaign, content: { ...campaign.content, ...patch } });

  const reach = countAudience(contacts, campaign.audience);
  const tags = tagOptions(contacts);
  const tagNames = tags.map((item) => item.tag);
  if (campaign.audience.type === 'tag' && !tagNames.includes(campaign.audience.value)) {
    tagNames.unshift(campaign.audience.value);
  }
  const audienceValue =
    campaign.audience.type === 'all'
      ? 'all'
      : `${campaign.audience.type}:${campaign.audience.value}`;

  const handleAudienceChange = (value: string) => {
    let audience: Audience;
    if (value === 'all') {
      audience = { type: 'all' };
    } else {
      const [kind, ...rest] = value.split(':');
      const val = rest.join(':');
      audience =
        kind === 'category'
          ? { type: 'category', value: val as ContactCategory }
          : { type: 'tag', value: val };
    }
    commit({ ...campaign, audience });
  };

  const handleStatusChange = (status: CampaignStatus) => {
    let scheduledDate = campaign.scheduledDate;
    if (status === 'scheduled' && !scheduledDate) {
      scheduledDate = offsetISO(7);
      showToast('Planned date set to one week from today. You can change it any time.', 'info');
    }
    commit({ ...campaign, status, scheduledDate });
  };

  const handleDateChange = (value: string) => {
    const scheduledDate = value || null;
    const status: CampaignStatus =
      !scheduledDate && campaign.status === 'scheduled' ? 'draft' : campaign.status;
    commit({ ...campaign, scheduledDate, status });
    if (status !== campaign.status) {
      showToast('Date cleared. Campaign moved to draft.', 'info');
    }
  };

  const handleSave = () => {
    if (!savedOnce) {
      commit(campaign);
      showToast('Draft saved.');
      return;
    }
    saveCampaign({ ...campaign, updatedAt: new Date().toISOString() });
    showToast('Campaign saved.');
  };

  const fileName = slugify(campaign.name || 'campaign');

  const handleExportHtml = () => {
    downloadFile(`${fileName}.html`, buildEmailHtml(campaign, settings), 'text/html;charset=utf-8');
    showToast('HTML email exported.');
  };

  const handleExportText = () => {
    downloadFile(`${fileName}.txt`, buildPlainText(campaign, settings), 'text/plain;charset=utf-8');
    showToast('Plain-text email exported.');
  };

  const handleDuplicate = () => {
    const copy = duplicateCampaign(campaign.id);
    if (!copy) {
      showToast('This campaign could not be duplicated.', 'error');
      return;
    }
    showToast(`"${campaign.name || 'Untitled campaign'}" duplicated as a draft.`);
    navigate(`/campaigns/${copy.id}/edit`);
  };

  const handleDelete = () => {
    if (!savedOnce) {
      navigate('/');
      return;
    }
    setDeleteOpen(false);
    deleteCampaign(campaign.id);
    showToast(`"${campaign.name || 'Untitled campaign'}" deleted.`);
    navigate('/');
  };

  const moreItems: ActionMenuItem[] = [
    {
      label: 'Duplicate',
      icon: Copy,
      onSelect: handleDuplicate,
      disabled: !savedOnce,
    },
    {
      label: 'Export HTML',
      icon: FileCode,
      onSelect: handleExportHtml,
      dividerBefore: true,
    },
    {
      label: 'Export plain text',
      icon: FileText,
      onSelect: handleExportText,
    },
    {
      label: 'Print summary',
      icon: Printer,
      onSelect: () => navigate(`/campaigns/${campaign.id}/print`),
      disabled: !savedOnce,
    },
    {
      label: savedOnce ? 'Delete campaign' : 'Discard blank draft',
      icon: Trash2,
      tone: 'danger',
      dividerBefore: true,
      onSelect: () => {
        if (savedOnce) setDeleteOpen(true);
        else navigate('/');
      },
    },
  ];

  const writerHref = savedOnce ? `/writer?campaign=${campaign.id}` : '/writer';
  const subjectCount = campaign.subject.length;
  const preheaderCount = campaign.preheader.length;
  const accent = /^#[0-9a-fA-F]{6}$/.test(campaign.content.accentColor)
    ? campaign.content.accentColor
    : '#3F624C';

  const checks = [
    { label: 'Campaign name added', ok: campaign.name.trim().length > 0 },
    { label: 'Subject line written', ok: campaign.subject.trim().length > 0 },
    { label: 'Preview text added', ok: campaign.preheader.trim().length > 0 },
    {
      label: 'Headline and body ready',
      ok: campaign.content.headline.trim().length > 0 && wordCount(campaign.content.body) > 8,
    },
    { label: 'Call to action set', ok: campaign.content.ctaLabel.trim().length > 0 },
    { label: 'Planned date set', ok: Boolean(campaign.scheduledDate) },
    { label: 'Audience has subscribed contacts', ok: reach > 0 },
  ];
  const completedChecks = checks.filter((check) => check.ok).length;
  const objective = objectiveMeta(campaign.objective);

  return (
    <div className="page-stack editor-page">
      <PageHeader
        eyebrow={
          <>
            <Link to="/" className="eyebrow-link">
              Campaigns
            </Link>
            <span className="eyebrow-sep">/</span>
            {savedOnce ? 'Edit campaign' : 'New campaign'}
          </>
        }
        title={savedOnce ? campaign.name || 'Untitled campaign' : 'Create a campaign'}
        subtitle={
          savedOnce
            ? 'Changes are saved automatically in this browser. Nothing is sent from this workspace.'
            : 'Add a name, choose an objective, and start writing. Your first change creates a saved draft.'
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={16} aria-hidden="true" />
              Preview
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <Save size={16} aria-hidden="true" />
              Save
            </button>
            <ActionMenu items={moreItems} label="More campaign actions" buttonClassName="icon-btn-bordered" />
          </>
        }
      />

      <div className="editor-layout">
        <div className="editor-main">
          {/* 01 — Details */}
          <section className="card editor-card">
            <div className="card-head editor-card-head">
              <div className="editor-card-heading">
                <span className="section-num">01</span>
                <div>
                  <h2 className="card-title">Campaign details</h2>
                  <p className="card-subtitle">
                    Name the campaign, set its objective, and choose who and when it is for.
                  </p>
                </div>
              </div>
            </div>

            <div className="editor-fields">
              <div className="field">
                <label htmlFor="campaign-name">Campaign name</label>
                <input
                  id="campaign-name"
                  className="input input-lg"
                  value={campaign.name}
                  onChange={(event) => update({ name: event.target.value })}
                  placeholder="e.g. New Year Reset: 15% off starter kits"
                  autoFocus={!existing}
                />
                <p className="field-hint">Internal name for your workspace. Recipients do not see it.</p>
              </div>

              <div className="field">
                <span className="field-label" id="objective-label">
                  Objective
                </span>
                <div
                  className="objective-grid"
                  role="group"
                  aria-labelledby="objective-label"
                >
                  {OBJECTIVES.map((item) => {
                    const selected = campaign.objective === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        className={cn('objective-option', selected && 'is-selected')}
                        aria-pressed={selected}
                        onClick={() => update({ objective: item.value })}
                        title={item.description}
                      >
                        <ObjectiveIcon objective={item.value} size={17} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="field-hint objective-help">
                  <strong>{objective.label}:</strong> {objective.description}
                </p>
              </div>

              <div className="field-row field-row-3">
                <div className="field">
                  <label htmlFor="campaign-status">Status</label>
                  <select
                    id="campaign-status"
                    className="select"
                    value={campaign.status}
                    onChange={(event) => handleStatusChange(event.target.value as CampaignStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="campaign-date">Planned date</label>
                  <input
                    id="campaign-date"
                    type="date"
                    className="input"
                    value={campaign.scheduledDate ?? ''}
                    onChange={(event) => handleDateChange(event.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="campaign-time">Planned time</label>
                  <input
                    id="campaign-time"
                    type="time"
                    className="input"
                    value={campaign.scheduledTime}
                    onChange={(event) =>
                      update({ scheduledTime: event.target.value || '09:00' })
                    }
                  />
                </div>
              </div>
              <p className="field-hint field-hint-tight">
                Dates are for planning only. Nothing is sent automatically from Fieldnote.
              </p>

              <div className="field">
                <label htmlFor="campaign-audience">Target audience</label>
                <select
                  id="campaign-audience"
                  className="select"
                  value={audienceValue}
                  onChange={(event) => handleAudienceChange(event.target.value)}
                >
                  <option value="all">All subscribers ({countAudience(contacts, { type: 'all' })})</option>
                  <optgroup label="Audience category">
                    {CONTACT_CATEGORIES.map((category) => (
                      <option key={category} value={`category:${category}`}>
                        {category} ({countAudience(contacts, { type: 'category', value: category })})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Tag">
                    {tagNames.map((tag) => (
                      <option key={tag} value={`tag:${tag}`}>
                        #{tag} ({countAudience(contacts, { type: 'tag', value: tag })})
                      </option>
                    ))}
                  </optgroup>
                </select>
                {reach > 0 ? (
                  <p className="reach-line">
                    <Users size={15} aria-hidden="true" />
                    Estimated reach: <strong>{reach} subscribed contacts</strong>{' '}
                    <span className="reach-note">from your local contact list</span>
                  </p>
                ) : (
                  <p className="reach-line reach-warning">
                    <AlertCircle size={15} aria-hidden="true" />
                    No subscribed contacts match this audience yet. Choose another audience or
                    update your contacts.
                  </p>
                )}
              </div>

              <div className="editor-card-foot">
                <span>Need a head start?</span>
                <Link to="/templates" className="text-link">
                  Browse the template library
                </Link>
              </div>
            </div>
          </section>

          {/* 02 — Subject */}
          <section className="card editor-card">
            <div className="card-head editor-card-head">
              <div className="editor-card-heading">
                <span className="section-num">02</span>
                <div>
                  <h2 className="card-title">Subject line &amp; preview text</h2>
                  <p className="card-subtitle">
                    The first things recipients see in their inbox.
                  </p>
                </div>
              </div>
              <Link to={writerHref} className="text-link">
                <Sparkles size={15} aria-hidden="true" />
                Open AI writer
              </Link>
            </div>

            <div className="editor-fields">
              <div className="field">
                <div className="label-row">
                  <label htmlFor="campaign-subject">Subject line</label>
                  <span className={cn('char-count', subjectCount > 60 && 'is-warn')}>
                    {subjectCount} characters
                  </span>
                </div>
                <input
                  id="campaign-subject"
                  className="input input-lg"
                  value={campaign.subject}
                  onChange={(event) => update({ subject: event.target.value })}
                  placeholder="Write a subject line that earns the open"
                />
                <p className="field-hint">Around 30–60 characters works well on most screens.</p>
              </div>

              <div className="field">
                <div className="label-row">
                  <label htmlFor="campaign-preheader">Preview text</label>
                  <span className={cn('char-count', preheaderCount > 95 && 'is-warn')}>
                    {preheaderCount} characters
                  </span>
                </div>
                <input
                  id="campaign-preheader"
                  className="input"
                  value={campaign.preheader}
                  onChange={(event) => update({ preheader: event.target.value })}
                  placeholder="A short line that adds context next to the subject"
                />
                <p className="field-hint">Aim for 40–90 characters. It should complement the subject, not repeat it.</p>
              </div>
            </div>
          </section>

          {/* 03 — Email */}
          <section className="card editor-card">
            <div className="card-head editor-card-head">
              <div className="editor-card-heading">
                <span className="section-num">03</span>
                <div>
                  <h2 className="card-title">Email content</h2>
                  <p className="card-subtitle">
                    Write the headline, main message, and call to action. Every field is editable.
                  </p>
                </div>
              </div>
            </div>

            <div className="editor-fields">
              <div className="field-row">
                <div className="field">
                  <label htmlFor="campaign-eyebrow">Eyebrow</label>
                  <input
                    id="campaign-eyebrow"
                    className="input"
                    value={campaign.content.eyebrow}
                    onChange={(event) => updateContent({ eyebrow: event.target.value })}
                    placeholder="e.g. The Monthly Fieldnote"
                  />
                </div>
                <div className="field">
                  <label htmlFor="campaign-headline">Headline</label>
                  <input
                    id="campaign-headline"
                    className="input"
                    value={campaign.content.headline}
                    onChange={(event) => updateContent({ headline: event.target.value })}
                    placeholder="The main promise of your email"
                  />
                </div>
              </div>

              <div className="field">
                <div className="label-row">
                  <label htmlFor="campaign-body">Email body</label>
                  <span className="char-count">{wordCount(campaign.content.body)} words</span>
                </div>
                <textarea
                  id="campaign-body"
                  className="textarea textarea-body"
                  value={campaign.content.body}
                  onChange={(event) => updateContent({ body: event.target.value })}
                  placeholder={'Hi {{first_name}},\n\nWrite your message here…'}
                />
                <p className="field-hint">
                  Separate paragraphs with a blank line. Start a line with • to make a bullet
                  list. Use <code>{'{{first_name}}'}</code> for the contact&rsquo;s first name.
                </p>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="campaign-cta-label">Button label</label>
                  <input
                    id="campaign-cta-label"
                    className="input"
                    value={campaign.content.ctaLabel}
                    onChange={(event) => updateContent({ ctaLabel: event.target.value })}
                    placeholder="e.g. Shop the collection"
                  />
                </div>
                <div className="field">
                  <label htmlFor="campaign-cta-url">Button link</label>
                  <input
                    id="campaign-cta-url"
                    className="input"
                    value={campaign.content.ctaUrl}
                    onChange={(event) => updateContent({ ctaUrl: event.target.value })}
                    placeholder="https://…"
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="campaign-secondary-heading">Secondary heading</label>
                  <input
                    id="campaign-secondary-heading"
                    className="input"
                    value={campaign.content.secondaryHeading}
                    onChange={(event) => updateContent({ secondaryHeading: event.target.value })}
                    placeholder="Optional short heading"
                  />
                </div>
                <div className="field">
                  <label htmlFor="campaign-secondary-body">Secondary text</label>
                  <textarea
                    id="campaign-secondary-body"
                    className="textarea"
                    rows={3}
                    value={campaign.content.secondaryBody}
                    onChange={(event) => updateContent({ secondaryBody: event.target.value })}
                    placeholder="Optional supporting note"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 04 — Design */}
          <section className="card editor-card">
            <div className="card-head editor-card-head">
              <div className="editor-card-heading">
                <span className="section-num">04</span>
                <div>
                  <h2 className="card-title">Design &amp; footer</h2>
                  <p className="card-subtitle">
                    Choose the image, accent color, and unsubscribe note for this email.
                  </p>
                </div>
              </div>
            </div>

            <div className="editor-fields">
              <div className="field">
                <span className="field-label">Built-in images</span>
                <ImagePicker
                  value={campaign.content.imageUrl}
                  onSelect={(url, alt) => updateContent({ imageUrl: url, imageAlt: alt })}
                />
              </div>

              <div className="field">
                <label htmlFor="campaign-image-url">Image URL</label>
                <input
                  id="campaign-image-url"
                  className="input"
                  value={campaign.content.imageUrl}
                  onChange={(event) => updateContent({ imageUrl: event.target.value })}
                  placeholder="/images/… or https://…"
                />
                <p className="field-hint">Clear this field to send a text-only email without a hero image.</p>
              </div>

              <div className="field">
                <label htmlFor="campaign-image-alt">Image description (alt text)</label>
                <input
                  id="campaign-image-alt"
                  className="input"
                  value={campaign.content.imageAlt}
                  onChange={(event) => updateContent({ imageAlt: event.target.value })}
                  placeholder="Describe the image for people who cannot see it"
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
                        campaign.content.accentColor.toLowerCase() === swatch.value.toLowerCase() &&
                          'is-selected',
                      )}
                      style={{ backgroundColor: swatch.value }}
                      onClick={() => updateContent({ accentColor: swatch.value })}
                      aria-label={`${swatch.name} accent color`}
                      aria-pressed={
                        campaign.content.accentColor.toLowerCase() === swatch.value.toLowerCase()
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
                <p className="field-hint">Used for the button, eyebrow text, and brand mark in this email.</p>
              </div>

              <div className="field">
                <label htmlFor="campaign-footer">Footer note</label>
                <textarea
                  id="campaign-footer"
                  className="textarea"
                  rows={3}
                  value={campaign.content.footerNote}
                  onChange={(event) => updateContent({ footerNote: event.target.value })}
                  placeholder="Explain why the reader received this email and how to unsubscribe."
                />
                <p className="field-hint">
                  The footer also includes your mailing address and unsubscribe links from Settings.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Live preview + readiness */}
        <aside className="editor-side">
          <div className="editor-sticky">
            <section className="card live-preview-card">
              <div className="card-head live-preview-head">
                <div>
                  <h2 className="card-title">Live preview</h2>
                  <p className="card-subtitle">Updates as you type</p>
                </div>
                <div className="live-preview-actions">
                  <div className="segmented segmented-sm" role="group" aria-label="Preview device">
                    <button
                      type="button"
                      className={cn('segmented-btn', previewDevice === 'desktop' && 'is-active')}
                      aria-pressed={previewDevice === 'desktop'}
                      onClick={() => setPreviewDevice('desktop')}
                    >
                      <Monitor size={14} aria-hidden="true" />
                      Desktop
                    </button>
                    <button
                      type="button"
                      className={cn('segmented-btn', previewDevice === 'mobile' && 'is-active')}
                      aria-pressed={previewDevice === 'mobile'}
                      onClick={() => setPreviewDevice('mobile')}
                    >
                      <Smartphone size={14} aria-hidden="true" />
                      Mobile
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-btn icon-btn-bordered"
                    onClick={() => setPreviewOpen(true)}
                    aria-label="Open full preview"
                    title="Open full preview"
                  >
                    <Maximize2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className={cn('live-preview-stage', previewDevice === 'mobile' && 'is-mobile')}>
                <div className="compact-inbox">
                  <div className="compact-inbox-subject">
                    {campaign.subject.trim() || 'Subject line not set yet'}
                  </div>
                  <div className="compact-inbox-preheader">
                    {campaign.preheader.trim() || 'Preview text not set yet'}
                  </div>
                </div>
                <EmailPreview
                  content={campaign.content}
                  settings={settings}
                  subject={campaign.subject}
                  preheader={campaign.preheader}
                  device={previewDevice}
                  showInboxMeta={false}
                />
              </div>
              <p className="live-preview-foot">
                Preview uses sample contact Maya. Open the full preview for the inbox view.
              </p>
            </section>

            <section className="card readiness-card">
              <div className="readiness-head">
                <div>
                  <h2 className="card-title">Readiness</h2>
                  <p className="card-subtitle">
                    {completedChecks} of {checks.length} checks complete
                  </p>
                </div>
                <span
                  className={cn(
                    'readiness-score',
                    completedChecks === checks.length && 'is-complete',
                  )}
                >
                  {Math.round((completedChecks / checks.length) * 100)}%
                </span>
              </div>
              <div className="progress-track readiness-progress" aria-hidden="true">
                <span
                  className={cn(
                    'progress-fill',
                    completedChecks === checks.length && 'progress-fill-complete',
                  )}
                  style={{ width: `${(completedChecks / checks.length) * 100}%` }}
                />
              </div>
              <ul className="readiness-list">
                {checks.map((check) => (
                  <li key={check.label} className={cn(check.ok && 'is-done')}>
                    {check.ok ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <Circle size={16} aria-hidden="true" />
                    )}
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
              <p className="readiness-note">
                A planning aid only — Fieldnote never sends email.
              </p>
            </section>
          </div>
        </aside>
      </div>

      <CampaignPreviewModal
        campaign={campaign}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this campaign?"
        description={
          <>
            <strong>{campaign.name || 'Untitled campaign'}</strong> will be removed from your
            workspace. This action cannot be undone.
          </>
        }
        confirmLabel="Delete campaign"
        tone="danger"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

