import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ClipboardList,
  Copy,
  Expand,
  FilePlus2,
  Lightbulb,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import { PageHeader, StatusBadge } from '../components/ui';
import { useApp } from '../context/AppContext';
import { OBJECTIVES, TONES, toneMeta } from '../lib/catalog';
import {
  SAMPLE_BRIEF,
  expandBody,
  generateDraft,
  rewriteBody,
  shortenBody,
} from '../lib/aiWriter';
import {
  applyWriterToCampaign,
  briefFromCampaign,
  campaignFromWriter,
  resultFromCampaign,
} from '../lib/campaigns';
import {
  cn,
  copyText,
  pluralize,
  wordCount,
} from '../lib/utils';
import type {
  Campaign,
  CampaignObjective,
  Tone,
  WriterBrief,
  WriterResult,
} from '../types';

function blankBrief(): WriterBrief {
  return {
    objective: 'promotion',
    topic: '',
    audience: 'our subscribers',
    keyPoints: '',
    tone: 'friendly',
    ctaGoal: '',
  };
}

function initialBriefFor(campaign: Campaign | null): WriterBrief {
  return campaign ? briefFromCampaign(campaign, 'friendly') : blankBrief();
}

export function AIWriterPage() {
  const [searchParams] = useSearchParams();
  const campaignId = searchParams.get('campaign');
  return <AIWriter key={campaignId ?? 'blank'} campaignId={campaignId} />;
}

function AIWriter({ campaignId }: { campaignId: string | null }) {
  const { campaigns, settings, saveCampaign, showToast } = useApp();
  const navigate = useNavigate();

  const initialCampaign = campaignId
    ? (campaigns.find((campaign) => campaign.id === campaignId) ?? null)
    : null;

  const [attached, setAttached] = useState<Campaign | null>(initialCampaign);
  const [brief, setBrief] = useState<WriterBrief>(() => initialBriefFor(initialCampaign));
  const [result, setResult] = useState<WriterResult | null>(() =>
    initialCampaign ? resultFromCampaign(initialCampaign, settings.brandName, 'friendly') : null,
  );
  const [selectedSubject, setSelectedSubject] = useState(0);
  const [ctaUrl, setCtaUrl] = useState(initialCampaign?.content.ctaUrl ?? '');
  const [pristine, setPristine] = useState(false);
  const [topicError, setTopicError] = useState(false);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const primarySubject = result
    ? (result.subjectLines[selectedSubject]?.trim() || result.subjectLines[0]?.trim() || '')
    : '';
  const words = result ? wordCount(result.body) : 0;
  const toneChanged = Boolean(result && brief.tone !== result.tone);

  /* ---------------- Brief ---------------- */

  const updateBrief = <K extends keyof WriterBrief>(key: K, value: WriterBrief[K]) => {
    setBrief((previous) => ({ ...previous, [key]: value }));
    if (key === 'topic' && String(value).trim()) setTopicError(false);
  };

  const scrollToOutput = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 1080px)').matches) {
      window.requestAnimationFrame(() => {
        outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleGenerate = () => {
    if (!brief.topic.trim()) {
      setTopicError(true);
      topicRef.current?.focus();
      showToast('Add a few words about what the email is about.', 'error');
      return;
    }
    setTopicError(false);
    const draft = generateDraft({ ...brief }, settings.brandName);
    setResult(draft);
    setSelectedSubject(0);
    setPristine(true);
    showToast('Email draft generated. Edit any field, or refine the copy.');
    scrollToOutput();
  };

  const handleSample = () => {
    const sample = { ...SAMPLE_BRIEF };
    setBrief(sample);
    setTopicError(false);
    setResult(generateDraft(sample, settings.brandName));
    setSelectedSubject(0);
    setPristine(true);
    showToast('Sample brief loaded and draft generated.', 'info');
    scrollToOutput();
  };

  const handleClear = () => {
    setBrief(blankBrief());
    setResult(null);
    setSelectedSubject(0);
    setPristine(false);
    setTopicError(false);
    showToast('Brief and draft cleared.', 'info');
  };

  const handleDetach = () => {
    setAttached(null);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/writer');
    }
    showToast('Campaign detached. You can now save this draft as a new campaign.', 'info');
  };

  /* ---------------- Result editing ---------------- */

  const patchResult = (patch: Partial<WriterResult>) => {
    setResult((previous) => (previous ? { ...previous, ...patch } : previous));
    setPristine(false);
  };

  const updateSubject = (index: number, value: string) => {
    if (!result) return;
    patchResult({
      subjectLines: result.subjectLines.map((line, lineIndex) =>
        lineIndex === index ? value : line,
      ),
    });
  };

  const handleCopy = async (value: string, successMessage: string) => {
    if (!value.trim()) {
      showToast('There is nothing to copy yet.', 'info');
      return;
    }
    const copied = await copyText(value);
    showToast(
      copied ? successMessage : 'Could not copy automatically. Select the text and copy it.',
      copied ? 'success' : 'error',
    );
  };

  const handleRefine = (action: 'rewrite' | 'shorten' | 'expand') => {
    if (!result) return;
    if (!result.body.trim()) {
      showToast('Add or generate some copy before refining it.', 'info');
      return;
    }

    if (action === 'rewrite') {
      if (pristine && brief.tone !== result.tone) {
        const fresh = generateDraft({ ...brief }, settings.brandName);
        setResult({
          ...result,
          body: fresh.body,
          headline: fresh.headline,
          preheader: fresh.preheader,
          subjectLines: fresh.subjectLines,
          ctaSuggestions: fresh.ctaSuggestions,
          tone: brief.tone,
        });
        setSelectedSubject(0);
        setPristine(true);
        showToast(`Draft rewritten in a ${toneMeta(brief.tone).label.toLowerCase()} tone.`);
        return;
      }
      const nextBody = rewriteBody(result.body, brief.tone, brief, settings.brandName);
      if (nextBody === result.body) {
        showToast('This copy already matches the selected tone.', 'info');
        return;
      }
      patchResult({ body: nextBody, tone: brief.tone });
      showToast(`Copy rewritten in a ${toneMeta(brief.tone).label.toLowerCase()} tone.`);
      return;
    }

    if (action === 'shorten') {
      const nextBody = shortenBody(result.body);
      if (nextBody === result.body) {
        showToast('This copy is already concise.', 'info');
        return;
      }
      patchResult({ body: nextBody });
      showToast('Copy shortened. You can still edit it by hand.');
      return;
    }

    const nextBody = expandBody(result.body, brief, brief.tone, settings.brandName);
    if (nextBody === result.body) {
      showToast('This copy already has plenty of detail. Edit it by hand to add more.', 'info');
      return;
    }
    patchResult({ body: nextBody });
    showToast('Copy expanded with more detail.');
  };

  const handleSaveAsNew = () => {
    if (!result) {
      showToast('Generate a draft before saving a campaign.', 'info');
      return;
    }
    const campaign = campaignFromWriter(result, brief, primarySubject, settings, ctaUrl);
    saveCampaign(campaign);
    showToast(`Draft "${campaign.name || 'Untitled campaign'}" saved to campaigns.`);
    navigate(`/campaigns/${campaign.id}/edit`);
  };

  const handleApplyToCampaign = () => {
    if (!attached || !result) {
      showToast('Generate a draft before applying it.', 'info');
      return;
    }
    const updated = applyWriterToCampaign(
      attached,
      result,
      brief,
      primarySubject,
      settings,
      ctaUrl,
    );
    saveCampaign(updated);
    showToast(`Copy applied to "${attached.name || 'Untitled campaign'}".`);
    navigate(`/campaigns/${updated.id}/edit`);
  };

  const activeTone = toneMeta(brief.tone);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Writing studio"
        title="AI Email Writer"
        subtitle="Turn a few notes into a polished campaign draft. The built-in assistant works offline, with no paid API and no account needed."
      />

      {attached ? (
        <div className="writer-context-bar">
          <div className="writer-context-main">
            <span className="writer-context-icon" aria-hidden="true">
              <ClipboardList size={17} />
            </span>
            <div>
              <div className="writer-context-label">Writing for an existing campaign</div>
              <div className="writer-context-name">
                {attached.name || 'Untitled campaign'}
                <StatusBadge status={attached.status} />
              </div>
            </div>
          </div>
          <div className="writer-context-actions">
            <Link to={`/campaigns/${attached.id}/edit`} className="text-link">
              Back to editor
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDetach}>
              <X size={14} aria-hidden="true" />
              Detach
            </button>
          </div>
        </div>
      ) : (
        <div className="assistant-note">
          <span className="assistant-note-pill">
            <Sparkles size={13} aria-hidden="true" />
            Built-in assistant
          </span>
          <p>
            Works offline in your browser. Every generated field stays editable, and nothing is
            sent until you export or paste it into your own email tool.
          </p>
        </div>
      )}

      <div className="writer-layout">
        {/* Brief */}
        <section className="card writer-brief" aria-label="Campaign brief">
          <div className="card-head">
            <div>
              <h2 className="card-title">Campaign brief</h2>
              <p className="card-subtitle">A few details shape the first draft.</p>
            </div>
            <button type="button" className="text-btn" onClick={handleClear}>
              <RotateCcw size={14} aria-hidden="true" />
              Clear
            </button>
          </div>

          <div className="writer-brief-fields">
            <div className="field">
              <label htmlFor="writer-objective">Objective</label>
              <select
                id="writer-objective"
                className="select"
                value={brief.objective}
                onChange={(event) =>
                  updateBrief('objective', event.target.value as CampaignObjective)
                }
              >
                {OBJECTIVES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="writer-topic">
                What is the email about? <span className="required-mark">Required</span>
              </label>
              <textarea
                id="writer-topic"
                ref={topicRef}
                className={cn('textarea', topicError && 'has-error')}
                rows={3}
                value={brief.topic}
                onChange={(event) => updateBrief('topic', event.target.value)}
                placeholder="e.g. Our Winter Edit is here — 20% off cozy essentials through Sunday."
                aria-invalid={topicError}
                aria-describedby={topicError ? 'writer-topic-error' : undefined}
              />
              {topicError ? (
                <p className="field-error" id="writer-topic-error" role="alert">
                  Add a sentence or two about what this email should announce or offer.
                </p>
              ) : (
                <p className="field-hint">
                  Write it the way you would explain it to a colleague. One or two sentences is
                  plenty.
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="writer-audience">Who is it for?</label>
              <input
                id="writer-audience"
                className="input"
                value={brief.audience}
                onChange={(event) => updateBrief('audience', event.target.value)}
                placeholder="e.g. our newsletter subscribers"
              />
            </div>

            <div className="field">
              <label htmlFor="writer-points">
                Key details or offer <span className="optional-mark">Optional</span>
              </label>
              <textarea
                id="writer-points"
                className="textarea"
                rows={4}
                value={brief.keyPoints}
                onChange={(event) => updateBrief('keyPoints', event.target.value)}
                placeholder={'Put each detail on its own line:\nThe Slow Morning Set — House Blend and a stoneware dripper\nUse code WINTER20 before Sunday'}
              />
              <p className="field-hint">
                Each line becomes a bullet point. Include prices, dates, or promo codes if they
                matter.
              </p>
            </div>

            <div className="field">
              <label htmlFor="writer-cta">
                Call-to-action goal <span className="optional-mark">Optional</span>
              </label>
              <input
                id="writer-cta"
                className="input"
                value={brief.ctaGoal}
                onChange={(event) => updateBrief('ctaGoal', event.target.value)}
                placeholder="e.g. Shop the Winter Edit"
              />
              <p className="field-hint">Used as the button label. You can pick another idea later.</p>
            </div>

            <div className="field">
              <span className="field-label" id="writer-tone-label">
                Tone
              </span>
              <div className="tone-chips" role="group" aria-labelledby="writer-tone-label">
                {TONES.map((tone) => (
                  <button
                    key={tone.value}
                    type="button"
                    className={cn('tone-chip', brief.tone === tone.value && 'is-active')}
                    aria-pressed={brief.tone === tone.value}
                    onClick={() => updateBrief('tone', tone.value as Tone)}
                    title={tone.description}
                  >
                    {tone.label}
                  </button>
                ))}
              </div>
              <p className="field-hint">
                <strong>{activeTone.label}:</strong> {activeTone.description}
              </p>
            </div>

            <button type="button" className="btn btn-primary btn-block btn-generate" onClick={handleGenerate}>
              <Sparkles size={17} aria-hidden="true" />
              {result ? 'Regenerate email draft' : 'Generate email draft'}
            </button>
            <button type="button" className="btn btn-secondary btn-block" onClick={handleSample}>
              <Lightbulb size={16} aria-hidden="true" />
              Try a sample brief
            </button>
            <p className="writer-privacy-note">
              Your brief stays in this browser. No text is sent to an external AI service.
            </p>
          </div>
        </section>

        {/* Output */}
        <div className="writer-output" ref={outputRef}>
          {!result ? (
            <section className="card writer-empty">
              <div className="writer-empty-art" aria-hidden="true">
                <span className="writer-empty-ring ring-one" />
                <span className="writer-empty-ring ring-two" />
                <span className="writer-empty-icon">
                  <Sparkles size={28} />
                </span>
                <span className="writer-empty-card card-a">
                  <i />
                  <i />
                  <i className="short" />
                </span>
                <span className="writer-empty-card card-b">
                  <i />
                  <i className="short" />
                </span>
              </div>
              <h2>Your draft will appear here</h2>
              <p>
                Describe your email in the brief, choose a tone, and select Generate. Then shape
                every line until it sounds like you.
              </p>
              <ol className="writer-steps">
                <li>
                  <span className="writer-step-num">1</span>
                  <span>
                    <strong>Generate</strong> a headline, subject-line variations, body copy, and
                    call-to-action ideas.
                  </span>
                </li>
                <li>
                  <span className="writer-step-num">2</span>
                  <span>
                    <strong>Refine</strong> the copy: switch tone, shorten, expand, or edit any
                    field by hand.
                  </span>
                </li>
                <li>
                  <span className="writer-step-num">3</span>
                  <span>
                    <strong>Save</strong> it as a campaign draft, then add images, audience, and a
                    planned date.
                  </span>
                </li>
              </ol>
              <div className="writer-empty-actions">
                <button type="button" className="btn btn-primary" onClick={handleSample}>
                  <Lightbulb size={16} aria-hidden="true" />
                  Try a sample brief
                </button>
                <Link to="/templates" className="btn btn-secondary">
                  Browse templates
                </Link>
              </div>
            </section>
          ) : (
            <>
              {/* Subject lines */}
              <section className="card writer-card">
                <div className="card-head">
                  <div>
                    <h2 className="card-title">Subject lines</h2>
                    <p className="card-subtitle">
                      {pluralize(result.subjectLines.length, 'variation')} ready to edit. Pick the
                      primary subject line for your campaign.
                    </p>
                  </div>
                </div>
                <div className="subject-list" role="radiogroup" aria-label="Primary subject line">
                  {result.subjectLines.map((line, index) => {
                    const primary = selectedSubject === index;
                    return (
                      <div
                        key={index}
                        className={cn('subject-row', primary && 'is-primary')}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={primary}
                          aria-label={`Use subject line ${index + 1} as primary`}
                          className="subject-radio"
                          onClick={() => setSelectedSubject(index)}
                        >
                          {primary ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : null}
                        </button>
                        <input
                          className="subject-input"
                          value={line}
                          onChange={(event) => updateSubject(index, event.target.value)}
                          aria-label={`Subject line variation ${index + 1}`}
                          placeholder="Subject line"
                        />
                        {primary ? <span className="primary-badge">Primary</span> : null}
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          onClick={() => handleCopy(line, 'Subject line copied.')}
                          aria-label={`Copy subject line ${index + 1}`}
                          title="Copy subject line"
                        >
                          <Copy size={15} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="field subject-preheader-field">
                  <div className="label-row">
                    <label htmlFor="writer-preheader">Preview text</label>
                    <span
                      className={cn(
                        'char-count',
                        result.preheader.length > 95 && 'is-warn',
                      )}
                    >
                      {result.preheader.length} characters
                    </span>
                  </div>
                  <input
                    id="writer-preheader"
                    className="input"
                    value={result.preheader}
                    onChange={(event) => patchResult({ preheader: event.target.value })}
                    placeholder="Short supporting line that appears beside the subject"
                  />
                </div>
              </section>

              {/* Email draft */}
              <section className="card writer-card">
                <div className="card-head">
                  <div>
                    <h2 className="card-title">Email draft</h2>
                    <p className="card-subtitle">
                      Edit any field, or use the refinement tools to adjust tone and length.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopy(result.body, 'Email body copied.')}
                  >
                    <Copy size={15} aria-hidden="true" />
                    Copy body
                  </button>
                </div>

                <div className="refine-bar">
                  <label className="refine-tone">
                    <span>Tone</span>
                    <select
                      className="select select-sm"
                      value={brief.tone}
                      onChange={(event) => updateBrief('tone', event.target.value as Tone)}
                      aria-label="Rewrite tone"
                    >
                      {TONES.map((tone) => (
                        <option key={tone.value} value={tone.value}>
                          {tone.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="refine-buttons">
                    <button
                      type="button"
                      className={cn('btn btn-secondary btn-sm', toneChanged && 'btn-attention')}
                      onClick={() => handleRefine('rewrite')}
                    >
                      <RefreshCw size={15} aria-hidden="true" />
                      Rewrite
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRefine('shorten')}
                    >
                      <Scissors size={15} aria-hidden="true" />
                      Shorten
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRefine('expand')}
                    >
                      <Expand size={15} aria-hidden="true" />
                      Expand
                    </button>
                  </div>
                  <span className="refine-count">{words} words</span>
                </div>
                <p className="refine-hint">
                  {toneChanged
                    ? `Tone is set to ${activeTone.label}. Select Rewrite to apply it to this draft.`
                    : 'Pick a tone, then select Rewrite. Shorten and Expand adjust the length of the current copy.'}
                </p>

                <div className="writer-fields">
                  <div className="field">
                    <label htmlFor="writer-headline">Headline</label>
                    <input
                      id="writer-headline"
                      className="input input-lg"
                      value={result.headline}
                      onChange={(event) => patchResult({ headline: event.target.value })}
                      placeholder="Email headline"
                    />
                  </div>
                  <div className="field">
                    <div className="label-row">
                      <label htmlFor="writer-body">Email body</label>
                      <span className="char-count">{pluralize(words, 'word')}</span>
                    </div>
                    <textarea
                      id="writer-body"
                      className="textarea textarea-draft"
                      value={result.body}
                      onChange={(event) => patchResult({ body: event.target.value })}
                      placeholder="Your email copy appears here."
                    />
                    <p className="field-hint">
                      Plain text with paragraphs and • bullet lists. <code>{'{{first_name}}'}</code>{' '}
                      is replaced with each contact&rsquo;s first name in previews.
                    </p>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="writer-cta-label">Button label</label>
                      <input
                        id="writer-cta-label"
                        className="input"
                        value={result.ctaLabel}
                        onChange={(event) => patchResult({ ctaLabel: event.target.value })}
                        placeholder="e.g. Shop the Winter Edit"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="writer-cta-url">Button link</label>
                      <input
                        id="writer-cta-url"
                        className="input"
                        value={ctaUrl}
                        onChange={(event) => setCtaUrl(event.target.value)}
                        placeholder="https://…"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* CTA ideas */}
              <section className="card writer-card">
                <div className="card-head">
                  <div>
                    <h2 className="card-title">Call-to-action ideas</h2>
                    <p className="card-subtitle">
                      Pick a button label. It updates the draft above and stays editable.
                    </p>
                  </div>
                </div>
                <div className="cta-suggestions">
                  {result.ctaSuggestions.map((suggestion) => {
                    const active =
                      result.ctaLabel.trim().toLowerCase() === suggestion.trim().toLowerCase();
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        className={cn('cta-suggestion', active && 'is-active')}
                        aria-pressed={active}
                        onClick={() => patchResult({ ctaLabel: suggestion })}
                      >
                        {active ? (
                          <Check size={14} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Megaphone size={14} aria-hidden="true" />
                        )}
                        {suggestion}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Save / apply */}
              <section className="card writer-actions">
                <div className="writer-actions-copy">
                  <h2 className="card-title">
                    {attached ? 'Use this copy in your campaign' : 'Save this draft as a campaign'}
                  </h2>
                  <p className="card-subtitle">
                    {attached
                      ? `Apply it to "${attached.name || 'Untitled campaign'}" or keep that campaign as it is and save a new draft.`
                      : 'The headline, subject, body, and button are added to a new campaign draft. Nothing is sent.'}
                  </p>
                </div>
                <div className="writer-actions-buttons">
                  {attached ? (
                    <>
                      <button type="button" className="btn btn-secondary" onClick={handleSaveAsNew}>
                        <FilePlus2 size={16} aria-hidden="true" />
                        Save as new campaign
                      </button>
                      <button type="button" className="btn btn-primary" onClick={handleApplyToCampaign}>
                        <Check size={16} aria-hidden="true" />
                        Apply to campaign
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={handleSaveAsNew}>
                      <FilePlus2 size={16} aria-hidden="true" />
                      Save as campaign draft
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

