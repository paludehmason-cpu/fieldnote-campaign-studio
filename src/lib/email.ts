import type { Campaign, Settings } from '../types';
import { SAMPLE_RECIPIENT } from './catalog';

/* ------------------------------------------------------------------ */
/* Merge tags                                                          */
/* ------------------------------------------------------------------ */

export interface MergeData {
  firstName?: string;
  brandName?: string;
  unsubscribeUrl?: string;
}

export function applyMergeTags(text: string, data: MergeData = {}): string {
  return text
    .replace(/\{\{\s*first_name\s*\}\}/gi, data.firstName ?? SAMPLE_RECIPIENT)
    .replace(/\{\{\s*brand_name\s*\}\}/gi, data.brandName ?? 'our team')
    .replace(/\{\{\s*unsubscribe_url\s*\}\}/gi, data.unsubscribeUrl ?? '#unsubscribe');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ------------------------------------------------------------------ */
/* Body parsing                                                        */
/* ------------------------------------------------------------------ */

export type BodyBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

const BULLET_RE = /^\s*(?:•|-|\*|\d+[.)])\s+/;

export function parseBodyBlocks(body: string): BodyBlock[] {
  const rawBlocks = body
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return rawBlocks.map((block) => {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    const bulletLines = lines.filter((line) => BULLET_RE.test(line));
    if (bulletLines.length > 0 && bulletLines.length >= Math.ceil(lines.length / 2)) {
      return {
        type: 'list',
        items: lines.map((line) => line.replace(BULLET_RE, '').trim()).filter(Boolean),
      };
    }
    return { type: 'paragraph', text: lines.join('\n') };
  });
}

/* ------------------------------------------------------------------ */
/* Export: plain text                                                  */
/* ------------------------------------------------------------------ */

export function buildPlainText(campaign: Campaign, settings: Settings): string {
  const c = campaign.content;
  const lines: string[] = [];
  lines.push(campaign.subject || '(No subject line)');
  if (campaign.preheader) lines.push(campaign.preheader);
  lines.push('');
  if (c.eyebrow) lines.push(c.eyebrow.toUpperCase());
  if (c.headline) lines.push(c.headline);
  lines.push('');
  if (c.body) lines.push(c.body.trim());
  lines.push('');
  if (c.ctaLabel) {
    lines.push(`[${c.ctaLabel}]`);
    if (c.ctaUrl) lines.push(c.ctaUrl);
    lines.push('');
  }
  if (c.secondaryHeading || c.secondaryBody) {
    lines.push('---');
    if (c.secondaryHeading) lines.push(c.secondaryHeading);
    if (c.secondaryBody) lines.push(c.secondaryBody);
    lines.push('');
  }
  lines.push('---');
  lines.push(settings.brandName);
  if (settings.mailingAddress) lines.push(settings.mailingAddress);
  if (c.footerNote) lines.push(c.footerNote);
  lines.push('Unsubscribe: {{unsubscribe_url}}');
  return `${lines.join('\n').trim()}\n`;
}

/* ------------------------------------------------------------------ */
/* Export: HTML email                                                  */
/* ------------------------------------------------------------------ */

export function resolveAssetUrl(url: string, origin?: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!origin) return trimmed;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return trimmed;
  return `${origin.replace(/\/$/, '')}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function bodyToHtml(body: string): string {
  const blocks = parseBodyBlocks(body);
  const html: string[] = [];
  blocks.forEach((block) => {
    if (block.type === 'list') {
      html.push(
        `<ul style="margin:14px 0 18px;padding-left:22px;color:#3F433C;font-size:15px;line-height:1.7;">${block.items
          .map(
            (item) =>
              `<li style="margin:0 0 8px;padding-left:4px;">${escapeHtml(item).replace(/\n/g, '<br />')}</li>`,
          )
          .join('')}</ul>`,
      );
    } else {
      html.push(
        `<p style="margin:0 0 16px;color:#3F433C;font-size:15px;line-height:1.72;">${escapeHtml(block.text).replace(/\n/g, '<br />')}</p>`,
      );
    }
  });
  return html.join('\n');
}

export function buildEmailHtml(
  campaign: Campaign,
  settings: Settings,
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
): string {
  const c = campaign.content;
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(c.accentColor) ? c.accentColor : '#3F624C';
  const brand = settings.brandName || 'Your brand';
  const initial = escapeHtml(brand.trim().charAt(0).toUpperCase() || 'F');
  const subject = escapeHtml(campaign.subject || campaign.name || 'Email campaign');
  const preheader = escapeHtml(campaign.preheader || '');
  const image = resolveAssetUrl(c.imageUrl, origin);
  const ctaUrl = c.ctaUrl || '{{cta_url}}';
  const footerNote = c.footerNote
    ? escapeHtml(c.footerNote)
    : 'You received this email because you subscribed to our list. Unsubscribe anytime.';

  const heroBlock = image
    ? `
              <tr>
                <td style="padding:0;">
                  <img src="${escapeHtml(image)}" width="640" alt="${escapeHtml(c.imageAlt || '')}" style="display:block;width:100%;max-width:640px;height:auto;border:0;outline:none;text-decoration:none;" />
                </td>
              </tr>`
    : '';

  const eyebrowBlock = c.eyebrow
    ? `<p style="margin:0 0 12px;color:${accent};font-size:11px;line-height:1.4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">${escapeHtml(c.eyebrow)}</p>`
    : '';

  const ctaBlock = c.ctaLabel
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;">
                <tr>
                  <td style="border-radius:8px;background-color:${accent};">
                    <a href="${escapeHtml(ctaUrl)}" target="_blank" style="display:inline-block;padding:14px 26px;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.2;font-weight:700;text-decoration:none;border-radius:8px;">${escapeHtml(c.ctaLabel)}</a>
                  </td>
                </tr>
              </table>`
    : '';

  const secondaryBlock =
    c.secondaryHeading || c.secondaryBody
      ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:30px;background-color:#F7F4EC;border-radius:12px;">
                <tr>
                  <td style="padding:22px 24px;">
                    ${
                      c.secondaryHeading
                        ? `<h2 style="margin:0 0 8px;color:#242822;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.3;font-weight:500;">${escapeHtml(c.secondaryHeading)}</h2>`
                        : ''
                    }
                    ${
                      c.secondaryBody
                        ? `<p style="margin:0;color:#4B5048;font-size:14px;line-height:1.7;">${escapeHtml(c.secondaryBody).replace(/\n/g, '<br />')}</p>`
                        : ''
                    }
                  </td>
                </tr>
              </table>`
      : '';

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${subject}</title>
    <style>
      @media only screen and (max-width: 640px) {
        .email-shell { width: 100% !important; }
        .email-pad { padding-left: 24px !important; padding-right: 24px !important; }
        .email-hero { height: auto !important; }
        .email-title { font-size: 27px !important; line-height: 1.2 !important; }
      }
      a { color: ${accent}; }
      @media (prefers-color-scheme: dark) {
        body, .email-outer { background-color: #F3EFE6 !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#F3EFE6;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${preheader}</div>
    <table role="presentation" class="email-outer" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3EFE6;">
      <tr>
        <td align="center" style="padding:32px 12px;">
          <table role="presentation" class="email-shell" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E8E3D8;">
            <tr>
              <td class="email-pad" style="padding:26px 40px 20px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" valign="middle">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;border-radius:17px;background-color:${accent};color:#FFFFFF;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:34px;font-weight:500;">${initial}</td>
                          <td style="padding-left:10px;color:#242822;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.2;font-weight:500;">${escapeHtml(brand)}</td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle" style="font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.4;">
                      <a href="{{view_in_browser_url}}" style="color:#8A8D83;text-decoration:underline;">View in browser</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>${heroBlock}
            <tr>
              <td class="email-pad" style="padding:34px 40px 28px;">
                ${eyebrowBlock}
                <h1 class="email-title" style="margin:0 0 20px;color:#242822;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.18;font-weight:500;letter-spacing:-0.01em;">${escapeHtml(c.headline || campaign.name || subject)}</h1>
                ${bodyToHtml(c.body)}${ctaBlock}${secondaryBlock}
              </td>
            </tr>
            <tr>
              <td class="email-pad" style="padding:26px 40px 30px;background-color:#F8F5EF;border-top:1px solid #EAE5DA;text-align:center;">
                <p style="margin:0 0 8px;color:#2D322C;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.4;">${escapeHtml(brand)}</p>
                <p style="margin:0 auto 8px;max-width:480px;color:#777B71;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.65;">${footerNote}</p>
                <p style="margin:0 0 10px;color:#8A8D83;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;">${escapeHtml(settings.mailingAddress || '')}</p>
                <p style="margin:0;color:#777B71;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;">
                  <a href="{{unsubscribe_url}}" style="color:#4A6A55;text-decoration:underline;">Unsubscribe</a>
                  &nbsp;·&nbsp;
                  <a href="{{preferences_url}}" style="color:#4A6A55;text-decoration:underline;">Update preferences</a>
                  &nbsp;·&nbsp;
                  <a href="{{view_in_browser_url}}" style="color:#4A6A55;text-decoration:underline;">View in browser</a>
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:14px 0 0;color:#9A9C92;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;">Sent with care by ${escapeHtml(brand)}. Nothing is sent automatically from Fieldnote.</p>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
}

