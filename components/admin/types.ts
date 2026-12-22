import type {Person} from '@/lib/types';
export type Metrics = {
  daily_active_users: number;
  weekly_active_users: number;
  monthly_active_users: number;
  total_users: number;
  total_companies?: number;
  pending_companies?: number;
  as_of: string;
};
export type UsageUser = Person & {
  last_active_at: string | null;
  active_days_30: number;
  events_today: number;
  events_7: number;
  events_30: number;
};
export type Company = {
  id: string;
  name: string;
  created_at: string;
  approval_status: string;
  approval_reason: string | null;
  approval_version: number;
  total_users: number;
  daily_active_users: number;
  weekly_active_users: number;
  monthly_active_users: number;
};
