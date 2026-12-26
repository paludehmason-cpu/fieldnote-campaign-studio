import { useMemo, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Pencil,
  Plus,
} from 'lucide-react';
import { CampaignPreviewModal } from '../components/CampaignPreviewModal';
import { Drawer, Modal } from '../components/Modal';
import {
  ObjectiveIcon,
  PageHeader,
  StatusBadge,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { objectiveMeta, statusLabel } from '../lib/catalog';
import {
  audienceLabel,
  cn,
  countAudience,
  formatDate,
  formatTimeLabel,
  offsetISO,
  safeParseISO,
} from '../lib/utils';
import type { Campaign, CampaignStatus } from '../types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isoOf(day: Date): string {
  return format(day, 'yyyy-MM-dd');
}

export function CalendarPage() {
  const { campaigns, contacts, saveCampaign, showToast } = useApp();
  const [view, setView] = useState<'month' | 'week'>('month');
  const [cursor, setCursor] = useState<Date>(() => startOfDay(new Date()));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [agendaDate, setAgendaDate] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [trayDragOver, setTrayDragOver] = useState(false);
  const draggingRef = useRef<string | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, Campaign[]>();
    campaigns.forEach((campaign) => {
      if (!campaign.scheduledDate) return;
      const list = map.get(campaign.scheduledDate) ?? [];
      list.push(campaign);
      map.set(campaign.scheduledDate, list);
    });
    map.forEach((list) => list.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)));
    return map;
  }, [campaigns]);

  const monthDays = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(cursor)),
        end: endOfWeek(endOfMonth(cursor)),
      }),
    [cursor],
  );

  const weekDays = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(cursor),
        end: endOfWeek(cursor),
      }),
    [cursor],
  );

  const unscheduled = useMemo(
    () => campaigns.filter((campaign) => !campaign.scheduledDate),
    [campaigns],
  );

  const weekStart = startOfWeek(cursor);
  const weekEnd = endOfWeek(cursor);
  const heading =
    view === 'month'
      ? format(cursor, 'MMMM yyyy')
      : isSameMonth(weekStart, weekEnd)
        ? `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'd, yyyy')}`
        : `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`;

  const selected = campaigns.find((campaign) => campaign.id === selectedId) ?? null;
  const previewCampaign = campaigns.find((campaign) => campaign.id === previewId) ?? null;

  const goToToday = () => setCursor(startOfDay(new Date()));
  const goPrevious = () => setCursor((previous) => (view === 'month' ? addMonths(previous, -1) : addWeeks(previous, -1)));
  const goNext = () => setCursor((previous) => (view === 'month' ? addMonths(previous, 1) : addWeeks(previous, 1)));

  const finishDrag = () => {
    draggingRef.current = null;
    setDraggingId(null);
    setDragOverDate(null);
    setTrayDragOver(false);
  };

  const handleDragStart = (campaign: Campaign, event: DragEvent<HTMLButtonElement>) => {
    if (campaign.status === 'completed') {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData('text/plain', campaign.id);
    event.dataTransfer.effectAllowed = 'move';
    draggingRef.current = campaign.id;
    setDraggingId(campaign.id);
  };

  const handleDragOverDate = (iso: string, event: DragEvent<HTMLElement>) => {
    if (!draggingRef.current) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverDate !== iso) setDragOverDate(iso);
  };

  const handleDragLeaveDate = (iso: string, event: DragEvent<HTMLElement>) => {
    const related = event.relatedTarget as Node | null;
    if (related && event.currentTarget.contains(related)) return;
    if (dragOverDate === iso) setDragOverDate(null);
  };

  const handleDropOnDate = (iso: string, event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || draggingRef.current;
    finishDrag();
    if (!id) return;
    const campaign = campaigns.find((item) => item.id === id);
    if (!campaign || campaign.status === 'completed' || campaign.scheduledDate === iso) return;
    saveCampaign({ ...campaign, scheduledDate: iso });
    const date = safeParseISO(iso);
    showToast(
      `"${campaign.name || 'Untitled campaign'}" moved to ${date ? format(date, 'MMM d') : iso}.`,
    );
  };

  const handleDropOnTray = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || draggingRef.current;
    finishDrag();
    if (!id) return;
    const campaign = campaigns.find((item) => item.id === id);
    if (!campaign || campaign.status === 'completed' || !campaign.scheduledDate) return;
    const nextStatus: CampaignStatus =
      campaign.status === 'scheduled' ? 'draft' : campaign.status;
    saveCampaign({ ...campaign, scheduledDate: null, status: nextStatus });
    showToast(
      nextStatus !== campaign.status
        ? `"${campaign.name || 'Untitled campaign'}" moved to drafts and removed from the calendar.`
        : `"${campaign.name || 'Untitled campaign'}" removed from the calendar.`,
    );
  };

  const openCampaign = (campaign: Campaign) => {
    setAgendaDate(null);
    setSelectedId(campaign.id);
  };

  const renderChip = (campaign: Campaign, showTime = false) => (
    <button
      key={campaign.id}
      type="button"
      className={cn(
        'cal-chip',
        `cal-chip-${campaign.status}`,
        draggingId === campaign.id && 'is-dragging',
      )}
      draggable={campaign.status !== 'completed'}
      onDragStart={(event) => handleDragStart(campaign, event)}
      onDragEnd={finishDrag}
      onClick={(event) => {
        event.stopPropagation();
        openCampaign(campaign);
      }}
      title={`${campaign.name || 'Untitled campaign'} · ${statusLabel(campaign.status)}`}
    >
      <span className="cal-chip-dot" aria-hidden="true" />
      {showTime ? (
        <span className="cal-chip-time">{formatTimeLabel(campaign.scheduledTime)}</span>
      ) : null}
      <span className="cal-chip-name">{campaign.name || 'Untitled campaign'}</span>
    </button>
  );

  const agendaCampaigns = agendaDate ? (byDate.get(agendaDate) ?? []) : [];
  const agendaDateObj = agendaDate ? safeParseISO(agendaDate) : null;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Planning"
        title="Campaign calendar"
        subtitle="See planned publication dates at a glance, track status, and drag drafts or scheduled campaigns to a new day."
        actions={
          <Link
            to={`/campaigns/new?date=${format(view === 'month' ? cursor : startOfWeek(cursor), 'yyyy-MM-dd')}`}
            className="btn btn-primary"
          >
            <Plus size={17} aria-hidden="true" />
            New campaign
          </Link>
        }
      />

      <section className="card calendar-card">
        <div className="calendar-toolbar">
          <div className="calendar-nav">
            <button
              type="button"
              className="icon-btn icon-btn-bordered"
              onClick={goPrevious}
              aria-label={view === 'month' ? 'Previous month' : 'Previous week'}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={goToToday}>
              Today
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-bordered"
              onClick={goNext}
              aria-label={view === 'month' ? 'Next month' : 'Next week'}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <h2 className="calendar-heading">{heading}</h2>
          </div>
          <div className="segmented" role="group" aria-label="Calendar view">
            <button
              type="button"
              className={cn('segmented-btn', view === 'month' && 'is-active')}
              aria-pressed={view === 'month'}
              onClick={() => setView('month')}
            >
              Month
            </button>
            <button
              type="button"
              className={cn('segmented-btn', view === 'week' && 'is-active')}
              aria-pressed={view === 'week'}
              onClick={() => setView('week')}
            >
              Week
            </button>
          </div>
        </div>

        <div className="cal-scroll">
          {view === 'month' ? (
            <div className="cal-month">
              <div className="cal-weekdays" aria-hidden="true">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="cal-grid">
                {monthDays.map((day) => {
                  const iso = isoOf(day);
                  const items = byDate.get(iso) ?? [];
                  const outside = !isSameMonth(day, cursor);
                  const today = iso === isoOf(new Date());
                  return (
                    <div
                      key={iso}
                      className={cn(
                        'cal-cell',
                        outside && 'is-outside',
                        today && 'is-today',
                        dragOverDate === iso && 'is-dragover',
                      )}
                      onDragOver={(event) => handleDragOverDate(iso, event)}
                      onDragLeave={(event) => handleDragLeaveDate(iso, event)}
                      onDrop={(event) => handleDropOnDate(iso, event)}
                    >
                      <div className="cal-cell-head">
                        <span className={cn('cal-daynum', today && 'is-today')}>
                          {format(day, 'd')}
                          {today ? <span className="sr-only"> (today)</span> : null}
                        </span>
                        <Link
                          to={`/campaigns/new?date=${iso}`}
                          className="day-add"
                          aria-label={`Create a campaign on ${format(day, 'MMMM d, yyyy')}`}
                        >
                          <Plus size={14} aria-hidden="true" />
                        </Link>
                      </div>
                      <div className="cal-cell-items">
                        {items.slice(0, 3).map((campaign) => renderChip(campaign))}
                        {items.length > 3 ? (
                          <button
                            type="button"
                            className="cal-more"
                            onClick={() => setAgendaDate(iso)}
                          >
                            +{items.length - 3} more
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="cal-week">
              {weekDays.map((day) => {
                const iso = isoOf(day);
                const items = byDate.get(iso) ?? [];
                const today = iso === isoOf(new Date());
                return (
                  <div
                    key={iso}
                    className={cn(
                      'cal-week-col',
                      today && 'is-today',
                      dragOverDate === iso && 'is-dragover',
                    )}
                    onDragOver={(event) => handleDragOverDate(iso, event)}
                    onDragLeave={(event) => handleDragLeaveDate(iso, event)}
                    onDrop={(event) => handleDropOnDate(iso, event)}
                  >
                    <div className="cal-week-head">
                      <div className="cal-week-date">
                        <span className="cal-week-dayname">{format(day, 'EEE')}</span>
                        <span className={cn('cal-daynum', today && 'is-today')}>
                          {format(day, 'd')}
                        </span>
                      </div>
                      <Link
                        to={`/campaigns/new?date=${iso}`}
                        className="day-add"
                        aria-label={`Create a campaign on ${format(day, 'MMMM d, yyyy')}`}
                      >
                        <Plus size={14} aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="cal-week-body">
                      {items.length > 0 ? (
                        items.map((campaign) => renderChip(campaign, true))
                      ) : (
                        <span className="cal-week-empty">No campaigns</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="calendar-footer">
          <div className="calendar-legend">
            <span className="legend-item">
              <i className="legend-dot legend-dot-sand" />
              Draft
            </span>
            <span className="legend-item">
              <i className="legend-dot legend-dot-green" />
              Scheduled
            </span>
            <span className="legend-item">
              <i className="legend-dot legend-dot-charcoal" />
              Completed
            </span>
          </div>
          <p className="calendar-hint">
            Drag a draft or scheduled campaign to another day to reschedule it. Click a campaign to
            open its details.
          </p>
        </div>
      </section>

      {unscheduled.length > 0 ? (
        <section
          className={cn('card unscheduled-card', trayDragOver && 'is-dragover')}
          onDragOver={(event) => {
            if (!draggingRef.current) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            if (!trayDragOver) setTrayDragOver(true);
          }}
          onDragLeave={(event) => {
            const related = event.relatedTarget as Node | null;
            if (related && event.currentTarget.contains(related)) return;
            setTrayDragOver(false);
          }}
          onDrop={handleDropOnTray}
        >
          <div className="card-head">
            <div>
              <h2 className="card-title">Needs a date</h2>
              <p className="card-subtitle">
                {unscheduled.length === 1
                  ? '1 campaign has no planned date yet.'
                  : `${unscheduled.length} campaigns have no planned date yet.`}{' '}
                Drag a campaign onto the calendar, or drop a dated campaign here to unschedule it.
              </p>
            </div>
            <span className="count-pill">{unscheduled.length}</span>
          </div>
          <div className="unscheduled-list">
            {unscheduled.map((campaign) => renderChip(campaign, true))}
          </div>
        </section>
      ) : null}

      {/* Day agenda for busy days */}
      <Modal
        open={Boolean(agendaDate)}
        onClose={() => setAgendaDate(null)}
        title={agendaDateObj ? format(agendaDateObj, 'EEEE, MMMM d') : 'Day agenda'}
        subtitle={`${agendaCampaigns.length} ${agendaCampaigns.length === 1 ? 'campaign' : 'campaigns'} planned`}
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setAgendaDate(null)}>
              Close
            </button>
            {agendaDate ? (
              <Link to={`/campaigns/new?date=${agendaDate}`} className="btn btn-primary">
                <Plus size={16} aria-hidden="true" />
                New campaign on this day
              </Link>
            ) : null}
          </>
        }
      >
        <ul className="agenda-list">
          {agendaCampaigns.map((campaign) => (
            <li key={campaign.id}>
              <button
                type="button"
                className="agenda-row"
                onClick={() => openCampaign(campaign)}
              >
                <span className="agenda-main">
                  <span className="agenda-name">{campaign.name || 'Untitled campaign'}</span>
                  <span className="agenda-subject">
                    {campaign.subject || 'No subject line yet'}
                  </span>
                </span>
                <span className="agenda-side">
                  <StatusBadge status={campaign.status} />
                  <span className="agenda-time">
                    <Clock size={13} aria-hidden="true" />
                    {formatTimeLabel(campaign.scheduledTime)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>

      {/* Campaign details drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name || 'Untitled campaign'}
        subtitle={
          selected ? (
            <span className="drawer-subtitle">
              <StatusBadge status={selected.status} />
              <span>
                {objectiveMeta(selected.objective).label} · {audienceLabel(selected.audience)}
              </span>
            </span>
          ) : undefined
        }
        footer={
          selected ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedId(null);
                  setPreviewId(selected.id);
                }}
              >
                <Eye size={16} aria-hidden="true" />
                Preview
              </button>
              <Link
                to={`/campaigns/${selected.id}/edit`}
                className="btn btn-primary"
                onClick={() => setSelectedId(null)}
              >
                <Pencil size={16} aria-hidden="true" />
                Edit campaign
              </Link>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="drawer-content">
            <section className="drawer-section">
              <h3 className="drawer-section-title">Schedule &amp; status</h3>
              <div className="field">
                <label htmlFor="drawer-status">Status</label>
                <select
                  id="drawer-status"
                  className="select"
                  value={selected.status}
                  onChange={(event) => {
                    const nextStatus = event.target.value as CampaignStatus;
                    const nextDate =
                      nextStatus === 'scheduled' && !selected.scheduledDate
                        ? offsetISO(7)
                        : selected.scheduledDate;
                    saveCampaign({ ...selected, status: nextStatus, scheduledDate: nextDate });
                    showToast(`Status changed to ${statusLabel(nextStatus)}.`);
                  }}
                >
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="drawer-date">Planned date</label>
                  <input
                    id="drawer-date"
                    type="date"
                    className="input"
                    value={selected.scheduledDate ?? ''}
                    onChange={(event) => {
                      const nextDate = event.target.value || null;
                      const nextStatus =
                        !nextDate && selected.status === 'scheduled' ? 'draft' : selected.status;
                      saveCampaign({
                        ...selected,
                        scheduledDate: nextDate,
                        status: nextStatus,
                      });
                      showToast(
                        nextDate
                          ? `Planned date updated to ${formatDate(nextDate, 'MMM d, yyyy')}.`
                          : nextStatus !== selected.status
                            ? 'Date cleared. Campaign moved to drafts.'
                            : 'Planned date cleared.',
                      );
                    }}
                  />
                </div>
                <div className="field">
                  <label htmlFor="drawer-time">Planned time</label>
                  <input
                    id="drawer-time"
                    type="time"
                    className="input"
                    value={selected.scheduledTime}
                    onChange={(event) => {
                      saveCampaign({ ...selected, scheduledTime: event.target.value || '09:00' });
                      showToast('Planned time updated.');
                    }}
                  />
                </div>
              </div>
              <p className="field-hint">
                Dates are for planning only. Nothing is sent from this workspace.
              </p>
            </section>

            <section className="drawer-section">
              <h3 className="drawer-section-title">Email</h3>
              <div className="drawer-detail">
                <span className="drawer-detail-label">Subject line</span>
                <p className="drawer-detail-value">
                  {selected.subject || <span className="muted">No subject line yet</span>}
                </p>
              </div>
              <div className="drawer-detail">
                <span className="drawer-detail-label">Preview text</span>
                <p className="drawer-detail-value">
                  {selected.preheader || <span className="muted">No preview text yet</span>}
                </p>
              </div>
              <div className="drawer-detail">
                <span className="drawer-detail-label">Audience</span>
                <p className="drawer-detail-value">
                  {audienceLabel(selected.audience)} ·{' '}
                  {countAudience(contacts, selected.audience)} subscribed contacts
                </p>
              </div>
              <div className="drawer-detail">
                <span className="drawer-detail-label">Objective</span>
                <p className="drawer-detail-value drawer-objective">
                  <ObjectiveIcon objective={selected.objective} size={15} />
                  {objectiveMeta(selected.objective).label}
                </p>
              </div>
            </section>
          </div>
        ) : null}
      </Drawer>

      <CampaignPreviewModal
        campaign={previewCampaign}
        open={Boolean(previewCampaign)}
        onClose={() => setPreviewId(null)}
      />
    </div>
  );
}
