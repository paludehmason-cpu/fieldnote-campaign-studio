import type { CSSProperties, ReactNode } from 'react';
import type { CampaignContent, Settings } from '../types';
import { SAMPLE_RECIPIENT } from '../lib/catalog';
import { applyMergeTags, parseBodyBlocks } from '../lib/email';
import { cn } from '../lib/utils';
import { BrandMark } from './ui';

export type PreviewDevice = 'desktop' | 'mobile';

interface EmailPreviewProps {
  content: CampaignContent;
  settings: Pick<Settings, 'brandName' | 'mailingAddress'> &
    Partial<Pick<Settings, 'fromName' | 'fromEmail'>>;
  subject?: string;
  preheader?: string;
  device?: PreviewDevice;
  showInboxMeta?: boolean;
  mergeTags?: boolean;
  className?: string;
}

function renderLines(text: string): ReactNode {
  const lines = text.split('\n');
  return lines.map((line, index) => (
    <span key={`${index}-${line.slice(0, 12)}`}>
      {index > 0 ? <br /> : null}
      {line}
    </span>
  ));
}

export function EmailPreview({
  content,
  settings,
  subject = '',
  preheader = '',
  device = 'desktop',
  showInboxMeta = true,
  mergeTags = true,
  className,
}: EmailPreviewProps) {
  const brandName = settings.brandName.trim() || 'Your brand';
  const fromName = settings.fromName || brandName;
  const fromEmail = settings.fromEmail || '';
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(content.accentColor)
    ? content.accentColor
    : '#3F624C';
  const t = (value: string) =>
    mergeTags ? applyMergeTags(value, { firstName: SAMPLE_RECIPIENT, brandName }) : value;

  const blocks = parseBodyBlocks(t(content.body));
  const footerNote = t(
    content.footerNote ||
      'You received this email because you subscribed to our list. No longer want these emails? Unsubscribe anytime.',
  );
  const hasContent = Boolean(content.headline || content.eyebrow || blocks.length > 0);
  const docStyle = { '--email-accent': accent } as CSSProperties;

  return (
    <div
      className={cn(
        'email-preview',
        device === 'mobile' ? 'is-mobile' : 'is-desktop',
        className,
      )}
    >
      {showInboxMeta ? (
        <div className="email-inbox-meta">
          <span className="inbox-avatar" style={{ backgroundColor: accent }} aria-hidden="true">
            {brandName.charAt(0).toUpperCase()}
          </span>
          <div className="inbox-meta-main">
            <div className="inbox-meta-top">
              <span className="inbox-from">{fromName}</span>
              {fromEmail ? <span className="inbox-address">&lt;{fromEmail}&gt;</span> : null}
              <span className="inbox-to">to Maya</span>
              <span className="inbox-time">9:41 AM</span>
            </div>
            <div className="inbox-subject">
              {subject.trim() ? t(subject) : 'Your subject line will appear here'}
            </div>
            <div className="inbox-snippet">
              {preheader.trim()
                ? t(preheader)
                : 'Preview text appears next to the subject line in most inboxes.'}
            </div>
          </div>
        </div>
      ) : null}

      <article
        className={cn('email-doc', device === 'mobile' && 'email-doc-mobile')}
        style={docStyle}
        aria-label={`Email preview${device === 'mobile' ? ' for mobile' : ' for desktop'}`}
      >
        <header className="email-doc-head">
          <div className="email-brand">
            <BrandMark size={30} />
            <span className="email-brand-name">{brandName}</span>
          </div>
          <span className="email-browser-link">View in browser</span>
        </header>

        {content.imageUrl ? (
          <div className="email-hero">
            <img src={content.imageUrl} alt={t(content.imageAlt || '')} />
          </div>
        ) : null}

        <div className="email-content">
          {content.eyebrow ? <div className="email-eyebrow">{t(content.eyebrow)}</div> : null}
          {content.headline ? <h1 className="email-headline">{t(content.headline)}</h1> : null}

          {blocks.map((block, index) =>
            block.type === 'list' ? (
              <ul className="email-list" key={`list-${index}`}>
                {block.items.map((item, itemIndex) => (
                  <li key={`${itemIndex}-${item.slice(0, 10)}`}>{renderLines(item)}</li>
                ))}
              </ul>
            ) : (
              <p className="email-paragraph" key={`p-${index}`}>
                {renderLines(block.text)}
              </p>
            ),
          )}

          {!hasContent ? (
            <p className="email-placeholder">
              Your email content will appear here as you write it.
            </p>
          ) : null}

          {content.ctaLabel ? (
            <div className="email-cta-row">
              <a
                className="email-cta"
                href={content.ctaUrl || '#cta'}
                onClick={(event) => event.preventDefault()}
                rel="noreferrer"
              >
                {t(content.ctaLabel)}
              </a>
            </div>
          ) : null}

          {content.secondaryHeading || content.secondaryBody ? (
            <div className="email-secondary">
              {content.secondaryHeading ? (
                <h2>{t(content.secondaryHeading)}</h2>
              ) : null}
              {content.secondaryBody ? (
                <p>{renderLines(t(content.secondaryBody))}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <footer className="email-footer">
          <div className="email-footer-brand">{brandName}</div>
          <p className="email-footer-note">{footerNote}</p>
          {settings.mailingAddress ? (
            <p className="email-footer-address">{settings.mailingAddress}</p>
          ) : null}
          <p className="email-footer-links">
            <a href="#unsubscribe" onClick={(event) => event.preventDefault()}>
              Unsubscribe
            </a>
            <span aria-hidden="true">·</span>
            <a href="#preferences" onClick={(event) => event.preventDefault()}>
              Update preferences
            </a>
            <span aria-hidden="true">·</span>
            <a href="#browser" onClick={(event) => event.preventDefault()}>
              View in browser
            </a>
          </p>
        </footer>
      </article>
    </div>
  );
}
