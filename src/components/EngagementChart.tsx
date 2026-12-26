import { useId } from 'react';
import type { Campaign } from '../types';
import { campaignRates, formatDate, formatPercent } from '../lib/utils';

interface EngagementChartProps {
  campaigns: Campaign[];
  emptyMessage?: string;
}

const WIDTH = 720;
const HEIGHT = 260;
const MARGIN = { top: 24, right: 22, bottom: 42, left: 44 };

export function EngagementChart({
  campaigns,
  emptyMessage = 'Complete a campaign with results to see this chart.',
}: EngagementChartProps) {
  const gradientId = useId().replace(/:/g, '');

  const data = campaigns
    .filter((campaign) => campaign.metrics && campaign.metrics.delivered > 0)
    .sort((a, b) => (a.scheduledDate ?? a.createdAt).localeCompare(b.scheduledDate ?? b.createdAt));

  if (data.length === 0) {
    return <div className="chart-empty">{emptyMessage}</div>;
  }

  const points = data.map((campaign) => {
    const rates = campaignRates(campaign.metrics);
    return {
      campaign,
      open: rates?.openRate ?? 0,
      click: rates?.clickRate ?? 0,
    };
  });

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const maxOpen = Math.max(...points.map((point) => point.open), 0.1);
  const yMax = Math.max(0.6, Math.ceil(maxOpen * 5) / 5);
  const tickCount = 3;
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) => (yMax * index) / tickCount);

  const xFor = (index: number) =>
    points.length === 1
      ? MARGIN.left + plotWidth / 2
      : MARGIN.left + (index / (points.length - 1)) * plotWidth;
  const yFor = (rate: number) => MARGIN.top + plotHeight - (rate / yMax) * plotHeight;

  const openPath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${xFor(index).toFixed(1)} ${yFor(point.open).toFixed(1)}`)
    .join(' ');
  const clickPath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${xFor(index).toFixed(1)} ${yFor(point.click).toFixed(1)}`)
    .join(' ');
  const areaPath = `${openPath} L ${xFor(points.length - 1).toFixed(1)} ${(MARGIN.top + plotHeight).toFixed(1)} L ${xFor(0).toFixed(1)} ${(MARGIN.top + plotHeight).toFixed(1)} Z`;
  const baseline = MARGIN.top + plotHeight;

  return (
    <div className="engagement-chart">
      <div className="chart-legend" aria-hidden="true">
        <span>
          <i className="legend-swatch legend-open" />
          Open rate
        </span>
        <span>
          <i className="legend-swatch legend-click" />
          Click-through rate
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Open rate and click-through rate for completed campaigns"
        className="chart-svg"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3F624C" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#3F624C" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={WIDTH - MARGIN.right}
                y1={y}
                y2={y}
                className="chart-grid-line"
              />
              <text x={MARGIN.left - 10} y={y + 4} textAnchor="end" className="chart-axis-text">
                {Math.round(tick * 100)}%
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={openPath} className="chart-line-open" />
        <path d={clickPath} className="chart-line-click" />

        {points.map((point, index) => {
          const x = xFor(index);
          const openY = yFor(point.open);
          const clickY = yFor(point.click);
          const title = `${point.campaign.name || 'Campaign'} · Open ${formatPercent(point.open)} · Click ${formatPercent(point.click)}`;
          return (
            <g key={point.campaign.id}>
              <circle cx={x} cy={clickY} r="4" className="chart-dot-click">
                <title>{title}</title>
              </circle>
              <circle cx={x} cy={openY} r="5" className="chart-dot-open">
                <title>{title}</title>
              </circle>
              <text
                x={points.length > 1 && index === 0 ? x - 2 : points.length > 1 && index === points.length - 1 ? x + 2 : x}
                y={openY - 11}
                textAnchor={
                  points.length > 1 && index === 0
                    ? 'start'
                    : points.length > 1 && index === points.length - 1
                      ? 'end'
                      : 'middle'
                }
                className="chart-point-label"
              >
                {formatPercent(point.open)}
              </text>
              <text
                x={x}
                y={baseline + 24}
                textAnchor="middle"
                className="chart-axis-text chart-x-label"
              >
                {point.campaign.scheduledDate
                  ? formatDate(point.campaign.scheduledDate, 'MMM d')
                  : 'No date'}
              </text>
            </g>
          );
        })}
        <line
          x1={MARGIN.left}
          x2={WIDTH - MARGIN.right}
          y1={baseline}
          y2={baseline}
          className="chart-baseline"
        />
      </svg>
    </div>
  );
}
