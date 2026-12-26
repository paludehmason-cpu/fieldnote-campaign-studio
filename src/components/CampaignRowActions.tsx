import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Copy,
  Eye,
  FileCode,
  FileText,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import type { Campaign } from '../types';
import { useApp } from '../context/AppContext';
import { buildEmailHtml, buildPlainText } from '../lib/email';
import { downloadFile, slugify } from '../lib/utils';
import { ActionMenu, type ActionMenuItem } from './ActionMenu';
import { CampaignPreviewModal } from './CampaignPreviewModal';
import { ConfirmDialog } from './Modal';

interface CampaignRowActionsProps {
  campaign: Campaign;
  navigateOnDuplicate?: boolean;
  navigateOnDelete?: boolean;
}

export function CampaignRowActions({
  campaign,
  navigateOnDuplicate = false,
  navigateOnDelete = false,
}: CampaignRowActionsProps) {
  const {
    settings,
    showToast,
    duplicateCampaign,
    deleteCampaign,
  } = useApp();
  const navigate = useNavigate();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const fileName = slugify(campaign.name || 'campaign');

  const exportHtml = () => {
    downloadFile(`${fileName}.html`, buildEmailHtml(campaign, settings), 'text/html;charset=utf-8');
    showToast('HTML email exported.');
  };

  const exportText = () => {
    downloadFile(`${fileName}.txt`, buildPlainText(campaign, settings), 'text/plain;charset=utf-8');
    showToast('Plain-text email exported.');
  };

  const printSummary = () => {
    navigate(`/campaigns/${campaign.id}/print`);
  };

  const items: ActionMenuItem[] = [
    {
      label: 'Edit campaign',
      icon: Pencil,
      onSelect: () => navigate(`/campaigns/${campaign.id}/edit`),
    },
    {
      label: 'Preview email',
      icon: Eye,
      onSelect: () => setPreviewOpen(true),
    },
    {
      label: 'Duplicate',
      icon: Copy,
      onSelect: () => {
        const copy = duplicateCampaign(campaign.id);
        if (!copy) {
          showToast('This campaign could not be duplicated.', 'error');
          return;
        }
        showToast(`"${campaign.name || 'Untitled campaign'}" duplicated as a draft.`);
        if (navigateOnDuplicate) navigate(`/campaigns/${copy.id}/edit`);
      },
    },
    {
      label: 'Export HTML',
      icon: FileCode,
      onSelect: exportHtml,
      dividerBefore: true,
    },
    {
      label: 'Export plain text',
      icon: FileText,
      onSelect: exportText,
    },
    {
      label: 'Print summary',
      icon: Printer,
      onSelect: printSummary,
    },
    {
      label: 'Delete campaign',
      icon: Trash2,
      tone: 'danger',
      dividerBefore: true,
      onSelect: () => setDeleteOpen(true),
    },
  ];

  return (
    <div className="row-actions">
      <ActionMenu items={items} label={`Actions for ${campaign.name || 'untitled campaign'}`} />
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
        onConfirm={() => {
          deleteCampaign(campaign.id);
          setDeleteOpen(false);
          showToast(`"${campaign.name || 'Untitled campaign'}" deleted.`);
          if (navigateOnDelete) navigate('/');
        }}
      />
    </div>
  );
}

