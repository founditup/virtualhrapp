'use client';

import { Panel, date } from '@/components/ui';
import { Metrics } from '@/components/admin/types';
export function UsageMetrics({
  metrics
}: {
  metrics: Metrics;
}) {
  return <><div className="stats usage-stats">{[['Active today', metrics.daily_active_users], ['Active · 7 days', metrics.weekly_active_users], ['Active · 30 days', metrics.monthly_active_users], ['Total accounts', metrics.total_users]].map(([label, value]) => <Panel key={label}><small>{label}</small><b className="stat-value">{value}</b></Panel>)}</div><p className="usage-note">Distinct users with recorded interaction. UTC calendar windows: today, today plus the previous 6 days, and today plus the previous 29 days. Background polling is excluded. Updated {date(metrics.as_of)}.</p></>;
}
