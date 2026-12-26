import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import type { Campaign } from '../types';
import { objectiveMeta } from '../lib/catalog';
import {
  audienceLabel,
  campaignRates,
  cn,
  formatDate,
  formatPercent,
} from '../lib/utils';
import { CampaignRowActions } from './CampaignRowActions';
import { EmptyState, ObjectiveIcon, StatusBadge } from './ui';

interface CampaignTableProps {
  campaigns: Campaign[];
  variant?: 'default' | 'analytics';
  emptyTitle?: string;
  emptyDescription?: string;
}

export function CampaignTable({
  campaigns,
  variant = 'default',
  emptyTitle = 'No campaigns yet',
  emptyDescription = 'Create a campaign to see it here.',
}: CampaignTableProps) {
  if (campaigns.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={emptyTitle}
        description={emptyDescription}
        compact
      />
    );
  }

  if (variant === 'analytics') {
    return (
      <div className="table-scroll">
        <table className="data-table campaign-table analytics-table">
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Status</th>
              <th className="hide-md">Planned date</th>
              <th className="num hide-sm">Delivered</th>
              <th className="num">Open rate</th>
              <th className="num hide-sm">Click rate</th>
              <th className="num hide-md">Unsub rate</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => {
              const rates = campaignRates(campaign.metrics);
              return (
                <tr key={campaign.id}>
                  <td>
                    <Link to={`/campaigns/${campaign.id}/edit`} className="table-campaign-link">
                      {campaign.name || 'Untitled campaign'}
                    </Link>
                    <div className="table-campaign-sub">{campaign.subject || 'No subject line yet'}</div>
                  </td>
                  <td>
                    <StatusBadge status={campaign.status} />
                  </td>
                  <td className="hide-md table-muted">
                    {campaign.scheduledDate ? formatDate(campaign.scheduledDate, 'MMM d, yyyy') : '—'}
                  </td>
                  <td className="num hide-sm table-muted">
                    {campaign.metrics ? campaign.metrics.delivered : '—'}
                  </td>
                  <td className="num table-strong">{rates ? formatPercent(rates.openRate) : '—'}</td>
                  <td className="num hide-sm">{rates ? formatPercent(rates.clickRate) : '—'}</td>
                  <td className="num hide-md">{rates ? formatPercent(rates.unsubRate, 2) : '—'}</td>
                  <td className="cell-actions">
                    <CampaignRowActions campaign={campaign} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table campaign-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Status</th>
            <th className="hide-md">Schedule</th>
            <th className="hide-sm">Audience</th>
            <th className="num">Open rate</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign) => {
            const rates = campaignRates(campaign.metrics);
            const objective = objectiveMeta(campaign.objective);
            return (
              <tr key={campaign.id}>
                <td>
                  <Link to={`/campaigns/${campaign.id}/edit`} className="table-campaign-link">
                    {campaign.name || 'Untitled campaign'}
                  </Link>
                  <div className="table-campaign-sub">
                    <ObjectiveIcon objective={campaign.objective} size={13} />
                    <span>{objective.label}</span>
                  </div>
                </td>
                <td>
                  <StatusBadge status={campaign.status} />
                </td>
                <td className="hide-md table-muted">
                  {campaign.scheduledDate ? (
                    <>
                      {formatDate(campaign.scheduledDate, 'MMM d, yyyy')}
                      <span className="table-time">{campaign.scheduledTime}</span>
                    </>
                  ) : (
                    'Not scheduled'
                  )}
                </td>
                <td className="hide-sm table-muted">{audienceLabel(campaign.audience)}</td>
                <td className={cn('num', rates && 'table-strong')}>
                  {rates ? formatPercent(rates.openRate) : '—'}
                </td>
                <td className="cell-actions">
                  <CampaignRowActions campaign={campaign} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
