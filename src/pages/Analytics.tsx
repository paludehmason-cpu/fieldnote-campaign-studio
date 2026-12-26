import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MailOpen,
  MousePointerClick,
  Send,
  Trophy,
  UserMinus,
} from 'lucide-react';
import { CampaignTable } from '../components/CampaignTable';
import { EngagementChart } from '../components/EngagementChart';
import {
  DemoNote,
  EmptyState,
  KpiCard,
  PageHeader,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  aggregateMetrics,
  campaignRates,
  formatNumber,
  formatPercent,
  offsetISO,
  pluralize,
} from '../lib/utils';

type RangeValue = '30' | '90' | 'all';

const RANGE_OPTIONS: { value: RangeValue; label: string }[] = [
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

export function Analytics() {
  const { campaigns } = useApp();
  const [range, setRange] = useState<RangeValue>('90');

  const completed = campaigns.filter((campaign) => campaign.status === 'completed');

  const scoped = useMemo(() => {
    if (range === 'all') return completed;
    const cutoff = offsetISO(-Number(range));
    return completed.filter((campaign) => !campaign.scheduledDate || campaign.scheduledDate >= cutoff);
  }, [completed, range]);

  const totals = aggregateMetrics(scoped);
  const hasResults = totals.campaigns > 0;

  const topPerformers = useMemo(() => {
    return [...scoped]
      .filter((campaign) => campaign.metrics && campaign.metrics.delivered > 0)
      .sort((a, b) => {
        const rateA = campaignRates(a.metrics)?.openRate ?? 0;
        const rateB = campaignRates(b.metrics)?.openRate ?? 0;
        return rateB - rateA;
      })
      .slice(0, 3);
  }, [scoped]);

  const allCampaigns = useMemo(
    () => [...campaigns].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [campaigns],
  );

  const rangeLabel = RANGE_OPTIONS.find((option) => option.value === range)?.label ?? '';

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Performance"
        title="Campaign analytics"
        subtitle="Understand what is working across your completed campaigns, then plan the next send with confidence."
        actions={
          <label className="select-field select-field-inline">
            <span className="sr-only">Summary period</span>
            <select
              className="select analytics-range-select"
              value={range}
              onChange={(event) => setRange(event.target.value as RangeValue)}
              aria-label="Summary period"
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <DemoNote>
        All figures are illustrative sample results. Summary rates use completed campaigns in the
        selected period, divided by delivered emails. Connect a delivery tool later to replace
        these numbers with live results — nothing is sent from this workspace.
      </DemoNote>

      <section aria-label="Performance summary" className="kpi-grid kpi-grid-4">
        <KpiCard
          label="Delivered"
          value={hasResults ? formatNumber(totals.delivered) : '—'}
          hint={`${rangeLabel} · ${pluralize(totals.campaigns, 'completed campaign')}`}
          icon={Send}
        />
        <KpiCard
          label="Open rate"
          value={hasResults ? formatPercent(totals.openRate) : '—'}
          hint={hasResults ? `${totals.opens} opens ÷ ${totals.delivered} delivered` : 'No sample results in this period'}
          icon={MailOpen}
          tone="accent"
        />
        <KpiCard
          label="Click-through rate"
          value={hasResults ? formatPercent(totals.clickRate) : '—'}
          hint={hasResults ? `${totals.clicks} clicks ÷ ${totals.delivered} delivered` : 'No sample results in this period'}
          icon={MousePointerClick}
        />
        <KpiCard
          label="Unsubscribe rate"
          value={hasResults ? formatPercent(totals.unsubRate, 2) : '—'}
          hint={hasResults ? `${pluralize(totals.unsubscribes, 'unsubscribe')} ÷ ${totals.delivered} delivered` : 'No sample results in this period'}
          icon={UserMinus}
        />
      </section>

      <div className="analytics-grid">
        <section className="card chart-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Engagement over time</h2>
              <p className="card-subtitle">
                Completed campaigns in the selected period · sample results
              </p>
            </div>
          </div>
          <EngagementChart
            campaigns={scoped}
            emptyMessage={`No completed campaigns with sample results in the ${rangeLabel.toLowerCase()} period. Try a wider period.`}
          />
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Top performers</h2>
              <p className="card-subtitle">Ranked by open rate in this period.</p>
            </div>
            <span className="card-icon" aria-hidden="true">
              <Trophy size={17} />
            </span>
          </div>

          {topPerformers.length > 0 ? (
            <ol className="performer-list">
              {topPerformers.map((campaign, index) => {
                const rates = campaignRates(campaign.metrics);
                if (!rates) return null;
                return (
                  <li key={campaign.id} className="performer-item">
                    <span className="performer-rank" aria-hidden="true">
                      {index + 1}
                    </span>
                    <div className="performer-main">
                      <Link to={`/campaigns/${campaign.id}/edit`} className="performer-name">
                        {campaign.name || 'Untitled campaign'}
                      </Link>
                      <div className="progress-track" aria-hidden="true">
                        <span
                          className="progress-fill"
                          style={{ width: `${Math.min(100, rates.openRate * 100)}%` }}
                        />
                      </div>
                      <div className="performer-meta">
                        <strong>{formatPercent(rates.openRate)}</strong> open ·{' '}
                        {formatPercent(rates.clickRate)} click
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              icon={Trophy}
              title="No ranked campaigns yet"
              description="Completed campaigns with sample results in this period will appear here."
              compact
            />
          )}

          <div className="insight-note">
            <strong>Reading the numbers:</strong> open rate is a useful first signal, but
            click-through rate shows whether the message and call to action worked together.
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">All campaigns</h2>
            <p className="card-subtitle">
              Every campaign in your workspace. Results only appear for completed campaigns that
              include sample data.
            </p>
          </div>
          <span className="count-pill">{campaigns.length} total</span>
        </div>
        <CampaignTable
          campaigns={allCampaigns}
          variant="analytics"
          emptyTitle="No campaigns yet"
          emptyDescription="Create your first campaign to start tracking its progress."
        />
      </section>
    </div>
  );
}
