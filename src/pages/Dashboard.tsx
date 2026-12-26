import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Mail,
  MailOpen,
  MousePointerClick,
  Plus,
  Sparkles,
  UserMinus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CampaignTable,
} from '../components/CampaignTable';
import { EngagementChart } from '../components/EngagementChart';
import {
  DemoNote,
  EmptyState,
  KpiCard,
  PageHeader,
} from '../components/ui';
import {
  aggregateMetrics,
  audienceLabel,
  categoryCounts,
  formatNumber,
  formatPercent,
  formatTimeLabel,
  pluralize,
  safeParseISO,
  truncate,
} from '../lib/utils';
import { CONTACT_CATEGORIES } from '../types';

export function Dashboard() {
  const { campaigns, contacts, settings } = useApp();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = settings.ownerName.trim().split(/\s+/)[0] || 'there';

  const completed = campaigns.filter((campaign) => campaign.status === 'completed');
  const scheduled = campaigns
    .filter((campaign) => campaign.status === 'scheduled')
    .sort((a, b) => (a.scheduledDate ?? '9999').localeCompare(b.scheduledDate ?? '9999'));
  const drafts = campaigns.filter((campaign) => campaign.status === 'draft');
  const totals = aggregateMetrics(completed);
  const hasResults = totals.campaigns > 0;

  const subscribed = contacts.filter((contact) => contact.status === 'subscribed').length;
  const pending = contacts.filter((contact) => contact.status === 'pending').length;
  const unsubscribed = contacts.filter((contact) => contact.status === 'unsubscribed').length;
  const counts = categoryCounts(contacts);

  const nextSend = scheduled[0];
  const nextSendDate = safeParseISO(nextSend?.scheduledDate);
  const recent = [...campaigns]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={format(now, 'EEEE, MMMM d')}
        title={`${greeting}, ${firstName}.`}
        subtitle="Plan, write, and prepare your next email campaign from one calm workspace."
        actions={
          <>
            <Link to="/writer" className="btn btn-secondary">
              <Sparkles size={16} aria-hidden="true" />
              Open AI writer
            </Link>
            <Link to="/campaigns/new" className="btn btn-primary">
              <Plus size={17} aria-hidden="true" />
              New campaign
            </Link>
          </>
        }
      />

      <DemoNote>
        Performance figures on this dashboard are illustrative results from demo campaigns. This
        workspace does not send email or connect to outside services.
      </DemoNote>

      <section aria-label="Workspace summary" className="kpi-grid">
        <KpiCard
          label="Campaigns created"
          value={formatNumber(campaigns.length)}
          hint={`${pluralize(drafts.length, 'draft')} · ${completed.length} completed`}
          icon={Mail}
        />
        <KpiCard
          label="Campaigns scheduled"
          value={formatNumber(scheduled.length)}
          hint={
            nextSendDate
              ? `Next: ${format(nextSendDate, 'MMM d')} · ${truncate(nextSend?.name ?? '', 26)}`
              : 'Nothing on the calendar yet'
          }
          icon={CalendarClock}
        />
        <KpiCard
          label="Total contacts"
          value={formatNumber(contacts.length)}
          hint={`${subscribed} subscribed · ${pending} pending · ${unsubscribed} unsubscribed`}
          icon={Users}
        />
        <KpiCard
          label="Open rate"
          value={hasResults ? formatPercent(totals.openRate) : '—'}
          hint={
            hasResults
              ? `Sample results · ${totals.opens} opens from ${totals.delivered} delivered`
              : 'Complete a demo campaign to see sample results'
          }
          icon={MailOpen}
          tone="accent"
        />
        <KpiCard
          label="Click-through rate"
          value={hasResults ? formatPercent(totals.clickRate) : '—'}
          hint={
            hasResults
              ? `${totals.clicks} clicks from ${totals.delivered} delivered (sample)`
              : 'Awaiting completed campaigns'
          }
          icon={MousePointerClick}
        />
        <KpiCard
          label="Unsubscribe rate"
          value={hasResults ? formatPercent(totals.unsubRate, 2) : '—'}
          hint={
            hasResults
              ? `${pluralize(totals.unsubscribes, 'unsubscribe')} from ${totals.delivered} delivered (sample)`
              : 'Awaiting completed campaigns'
          }
          icon={UserMinus}
        />
      </section>

      <div className="dash-grid">
        <div className="dash-main">
          <section className="card chart-card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Engagement across completed campaigns</h2>
                <p className="card-subtitle">
                  Open rate and click-through rate over time · sample results
                </p>
              </div>
              <Link to="/analytics" className="text-link">
                View analytics
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <EngagementChart
              campaigns={campaigns}
              emptyMessage="Mark a demo campaign as completed to see its sample results here."
            />
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Recent campaigns</h2>
                <p className="card-subtitle">Pick up where you left off, or open a campaign to edit.</p>
              </div>
              <Link to="/analytics" className="text-link">
                All campaigns
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <CampaignTable
              campaigns={recent}
              emptyTitle="No campaigns yet"
              emptyDescription="Start from a template or build a campaign from scratch."
            />
          </section>
        </div>

        <aside className="dash-side">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Upcoming schedule</h2>
                <p className="card-subtitle">Planned campaigns, in date order.</p>
              </div>
              <Link to="/calendar" className="icon-link" aria-label="Open campaign calendar">
                <CalendarDays size={18} aria-hidden="true" />
              </Link>
            </div>

            {scheduled.length > 0 ? (
              <ul className="upcoming-list">
                {scheduled.slice(0, 4).map((campaign) => {
                  const date = safeParseISO(campaign.scheduledDate);
                  return (
                    <li key={campaign.id}>
                      <Link to={`/campaigns/${campaign.id}/edit`} className="upcoming-item">
                        <span className="upcoming-date" aria-hidden="true">
                          <span className="upcoming-month">
                            {date ? format(date, 'MMM') : '—'}
                          </span>
                          <span className="upcoming-day">{date ? format(date, 'd') : '·'}</span>
                        </span>
                        <span className="upcoming-text">
                          <span className="upcoming-name">
                            {campaign.name || 'Untitled campaign'}
                          </span>
                          <span className="upcoming-meta">
                            {campaign.scheduledTime
                              ? formatTimeLabel(campaign.scheduledTime)
                              : 'Time not set'}{' '}
                            · {audienceLabel(campaign.audience)}
                          </span>
                        </span>
                        <ArrowRight size={16} className="upcoming-arrow" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="Nothing scheduled yet"
                description="Give a campaign a date and a scheduled status to see it here."
                action={
                  <Link to="/calendar" className="btn btn-secondary btn-sm">
                    Open calendar
                  </Link>
                }
                compact
              />
            )}

            {scheduled.length > 4 ? (
              <Link to="/calendar" className="card-foot-link">
                View all {scheduled.length} scheduled campaigns
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : null}
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Audience snapshot</h2>
                <p className="card-subtitle">
                  {pluralize(contacts.length, 'contact')} across{' '}
                  {pluralize(CONTACT_CATEGORIES.length, 'segment')}.
                </p>
              </div>
              <Link to="/contacts" className="icon-link" aria-label="Manage contacts and audiences">
                <Users size={18} aria-hidden="true" />
              </Link>
            </div>

            {contacts.length > 0 ? (
              <>
                <div className="audience-status-row">
                  <span className="audience-status">
                    <i className="legend-dot legend-dot-green" />
                    {subscribed} subscribed
                  </span>
                  <span className="audience-status">
                    <i className="legend-dot legend-dot-amber" />
                    {pending} pending
                  </span>
                  <span className="audience-status">
                    <i className="legend-dot legend-dot-muted" />
                    {unsubscribed} unsubscribed
                  </span>
                </div>
                <ul className="segment-bars">
                  {CONTACT_CATEGORIES.map((category) => {
                    const count = counts[category];
                    const percent = Math.round((count / Math.max(contacts.length, 1)) * 100);
                    return (
                      <li key={category}>
                        <div className="segment-bar-head">
                          <span>{category}</span>
                          <span className="segment-bar-count">{count}</span>
                        </div>
                        <div className="progress-track" aria-hidden="true">
                          <span className="progress-fill" style={{ width: `${percent}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <Link to="/contacts" className="card-foot-link">
                  Manage contacts &amp; segments
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <EmptyState
                icon={Users}
                title="No contacts yet"
                description="Add a few contacts to build your first audience segment."
                action={
                  <Link to="/contacts" className="btn btn-secondary btn-sm">
                    Add contacts
                  </Link>
                }
                compact
              />
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

