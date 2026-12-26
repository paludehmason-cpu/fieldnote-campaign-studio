import { Link, useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, Printer } from 'lucide-react';
import { BrandMark } from '../components/ui';
import { useApp } from '../context/AppContext';
import { objectiveMeta, statusLabel } from '../lib/catalog';
import { parseBodyBlocks } from '../lib/email';
import {
  audienceLabel,
  campaignRates,
  countAudience,
  formatNumber,
  formatPercent,
  scheduleLabel,
} from '../lib/utils';

export function PrintSummary() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { campaigns, contacts, templates, settings } = useApp();
  const campaign = campaigns.find((item) => item.id === id) ?? null;

  if (!campaign) {
    return (
      <div className="print-missing">
        <BrandMark size={44} />
        <h1>Campaign not found</h1>
        <p>This campaign may have been deleted, so there is no summary to print.</p>
        <Link to="/" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const content = campaign.content;
  const objective = objectiveMeta(campaign.objective);
  const templateName =
    templates.find((template) => template.id === campaign.templateId)?.name ?? 'Started from scratch';
  const reach = countAudience(contacts, campaign.audience);
  const rates = campaignRates(campaign.metrics);
  const accent = /^#[0-9a-fA-F]{6}$/.test(content.accentColor) ? content.accentColor : '#3F624C';
  const blocks = parseBodyBlocks(content.body);

  const handleBack = () => {
    navigate(`/campaigns/${campaign.id}/edit`);
  };

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button type="button" className="btn btn-secondary" onClick={handleBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
        <div className="print-toolbar-right">
          <span className="print-toolbar-note">Choose “Save as PDF” in the print dialog to keep a copy.</span>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            Print summary
          </button>
        </div>
      </div>

      <article className="print-sheet">
        <header className="print-head">
          <div className="print-brand">
            <BrandMark size={38} />
            <div>
              <div className="print-brand-name">Fieldnote</div>
              <div className="print-brand-sub">Campaign summary</div>
            </div>
          </div>
          <div className="print-head-meta">
            <span>{settings.workspaceName}</span>
            <span>Prepared {format(new Date(), 'MMMM d, yyyy')}</span>
          </div>
        </header>

        <section className="print-title-block">
          <div className="print-kicker">
            {objective.label} <span aria-hidden="true">·</span> {statusLabel(campaign.status)}
          </div>
          <h1>{campaign.name || 'Untitled campaign'}</h1>
          <div className="print-subject-grid">
            <div>
              <span className="print-label">Subject line</span>
              <p>{campaign.subject || '—'}</p>
            </div>
            <div>
              <span className="print-label">Preview text</span>
              <p>{campaign.preheader || '—'}</p>
            </div>
          </div>
        </section>

        <section className="print-info-grid" aria-label="Campaign details">
          <div>
            <span className="print-label">Status</span>
            <strong>{statusLabel(campaign.status)}</strong>
          </div>
          <div>
            <span className="print-label">Planned schedule</span>
            <strong>{scheduleLabel(campaign)}</strong>
          </div>
          <div>
            <span className="print-label">Audience</span>
            <strong>
              {audienceLabel(campaign.audience)} · {reach} subscribed
            </strong>
          </div>
          <div>
            <span className="print-label">From</span>
            <strong>
              {settings.fromName} &lt;{settings.fromEmail}&gt;
            </strong>
          </div>
          <div>
            <span className="print-label">Reply-to</span>
            <strong>{settings.replyTo || '—'}</strong>
          </div>
          <div>
            <span className="print-label">Template</span>
            <strong>{templateName}</strong>
          </div>
        </section>

        <section className="print-section">
          <h2>Message overview</h2>
          <div className="print-message">
            {content.eyebrow ? <div className="print-eyebrow">{content.eyebrow}</div> : null}
            <h3>{content.headline || 'No headline set'}</h3>
            {blocks.length > 0 ? (
              blocks.map((block, index) =>
                block.type === 'list' ? (
                  <ul key={`print-list-${index}`}>
                    {block.items.map((item, itemIndex) => (
                      <li key={`print-item-${itemIndex}`}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={`print-p-${index}`} className="print-paragraph">
                    {block.text.split('\n').map((line, lineIndex) => (
                      <span key={`print-line-${lineIndex}`}>
                        {lineIndex > 0 ? <br /> : null}
                        {line}
                      </span>
                    ))}
                  </p>
                ),
              )
            ) : (
              <p className="print-muted">No email body has been written yet.</p>
            )}

            <div className="print-cta">
              <span className="print-label">Call to action</span>
              <strong>{content.ctaLabel || 'No button label set'}</strong>
              <span className="print-cta-url">{content.ctaUrl || 'No button link set'}</span>
            </div>

            {content.secondaryHeading || content.secondaryBody ? (
              <div className="print-secondary">
                {content.secondaryHeading ? <h4>{content.secondaryHeading}</h4> : null}
                {content.secondaryBody ? <p>{content.secondaryBody}</p> : null}
              </div>
            ) : null}
          </div>
          <p className="print-small-note">
            Merge tags such as <code>{'{{first_name}}'}</code> stay in the copy for your sending
            tool. Previews replace them with the sample contact name.
          </p>
        </section>

        <section className="print-section print-two-col">
          <div>
            <h2>Design &amp; footer</h2>
            <dl className="print-dl">
              <div>
                <dt>Accent color</dt>
                <dd>
                  <span className="print-color" style={{ backgroundColor: accent }} aria-hidden="true" />
                  {accent}
                </dd>
              </div>
              <div>
                <dt>Hero image</dt>
                <dd>{content.imageUrl || 'No image (text-only email)'}</dd>
              </div>
              <div>
                <dt>Image description</dt>
                <dd>{content.imageAlt || '—'}</dd>
              </div>
              <div>
                <dt>Footer note</dt>
                <dd>{content.footerNote || '—'}</dd>
              </div>
              <div>
                <dt>Mailing address</dt>
                <dd>{settings.mailingAddress || '—'}</dd>
              </div>
            </dl>
          </div>

          <div>
            <h2>Results</h2>
            {rates && campaign.metrics ? (
              <>
                <div className="print-results-grid">
                  <div>
                    <span className="print-label">Delivered</span>
                    <strong>{formatNumber(campaign.metrics.delivered)}</strong>
                  </div>
                  <div>
                    <span className="print-label">Open rate</span>
                    <strong>{formatPercent(rates.openRate)}</strong>
                  </div>
                  <div>
                    <span className="print-label">Click rate</span>
                    <strong>{formatPercent(rates.clickRate)}</strong>
                  </div>
                  <div>
                    <span className="print-label">Unsubscribe rate</span>
                    <strong>{formatPercent(rates.unsubRate, 2)}</strong>
                  </div>
                </div>
                <p className="print-small-note">
                  Sample results for demonstration. Opens: {campaign.metrics.opens} · Clicks:{' '}
                  {campaign.metrics.clicks} · Unsubscribes: {campaign.metrics.unsubscribes}.
                </p>
              </>
            ) : (
              <p className="print-muted">
                No sample results are attached to this campaign. Results appear here for completed
                demo campaigns with performance data.
              </p>
            )}

            <div className="print-checklist">
              <h3>Before you export</h3>
              <ul>
                <li>Check the subject line and preview text on desktop and mobile.</li>
                <li>Confirm the audience, planned date, and status.</li>
                <li>Replace local image links with hosted images in your sending tool.</li>
                <li>Export HTML or plain text, then import it into your email service.</li>
              </ul>
            </div>
          </div>
        </section>

        <footer className="print-foot">
          <span>Fieldnote Campaign Studio · Local demo workspace</span>
          <span>No emails were sent. Generated {format(new Date(), 'MMM d, yyyy · h:mm a')}</span>
        </footer>
      </article>
    </div>
  );
}
