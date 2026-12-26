import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCode, FileText, Monitor, Printer, Smartphone } from 'lucide-react';
import type { Campaign } from '../types';
import { useApp } from '../context/AppContext';
import { buildEmailHtml, buildPlainText } from '../lib/email';
import { cn, downloadFile, slugify } from '../lib/utils';
import { EmailPreview, type PreviewDevice } from './EmailPreview';
import { Modal } from './Modal';

interface CampaignPreviewModalProps {
  campaign: Campaign | null;
  open: boolean;
  onClose: () => void;
}

export function CampaignPreviewModal({ campaign, open, onClose }: CampaignPreviewModalProps) {
  const { settings, showToast } = useApp();
  const navigate = useNavigate();
  const [device, setDevice] = useState<PreviewDevice>('desktop');

  useEffect(() => {
    if (open) setDevice('desktop');
  }, [open, campaign?.id]);

  if (!campaign) return null;

  const fileName = slugify(campaign.name || 'campaign');

  const handleExportHtml = () => {
    downloadFile(`${fileName}.html`, buildEmailHtml(campaign, settings), 'text/html;charset=utf-8');
    showToast('HTML email exported.');
  };

  const handleExportText = () => {
    downloadFile(`${fileName}.txt`, buildPlainText(campaign, settings), 'text/plain;charset=utf-8');
    showToast('Plain-text email exported.');
  };

  const handlePrint = () => {
    onClose();
    navigate(`/campaigns/${campaign.id}/print`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={campaign.name || 'Untitled campaign'}
      subtitle="Campaign preview with sample recipient Maya. Merge tags are filled in for preview."
      size="xl"
      className="preview-modal"
      bodyClassName="preview-modal-body"
      headerExtra={
        <div className="segmented" role="group" aria-label="Preview device">
          <button
            type="button"
            className={cn('segmented-btn', device === 'desktop' && 'is-active')}
            aria-pressed={device === 'desktop'}
            onClick={() => setDevice('desktop')}
          >
            <Monitor size={15} aria-hidden="true" />
            Desktop
          </button>
          <button
            type="button"
            className={cn('segmented-btn', device === 'mobile' && 'is-active')}
            aria-pressed={device === 'mobile'}
            onClick={() => setDevice('mobile')}
          >
            <Smartphone size={15} aria-hidden="true" />
            Mobile
          </button>
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={handlePrint}>
            <Printer size={16} aria-hidden="true" />
            Print summary
          </button>
          <div className="modal-foot-group">
            <button type="button" className="btn btn-secondary" onClick={handleExportText}>
              <FileText size={16} aria-hidden="true" />
              Export .txt
            </button>
            <button type="button" className="btn btn-primary" onClick={handleExportHtml}>
              <FileCode size={16} aria-hidden="true" />
              Export HTML
            </button>
          </div>
        </>
      }
    >
      <div className={cn('preview-stage', device === 'mobile' && 'is-mobile')}>
        <EmailPreview
          content={campaign.content}
          settings={settings}
          subject={campaign.subject}
          preheader={campaign.preheader}
          device={device}
          showInboxMeta
        />
      </div>
      <p className="preview-footnote">
        Links are inactive in preview. Exported files keep merge tags like{' '}
        <code>{'{{first_name}}'}</code> and unsubscribe placeholders so you can import them into
        your email tool later.
      </p>
    </Modal>
  );
}
