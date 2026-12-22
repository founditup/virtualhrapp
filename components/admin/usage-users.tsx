'use client';

import { date } from '@/components/ui';
import { UsageUser } from '@/components/admin/types';
export function UsageUsers({
  users,
  onEdit,
  currentUserId
}: {
  users: UsageUser[];
  onEdit?: (p: UsageUser) => void;
  currentUserId?: string;
}) {
  return <div className="table-scroll"><table><thead><tr><th>User</th><th>Role</th><th>Today</th><th>7 days</th><th>30 days</th><th>Last active</th>{onEdit && <th>Account</th>}</tr></thead><tbody>{users.map(p => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.email}</small>{!p.active && <small>Account inactive</small>}</td><td>{p.role}</td><td>{p.events_today ?? 0}</td><td>{p.events_7 ?? 0}</td><td>{p.events_30 ?? 0}<small>{p.active_days_30 ?? 0} active days</small></td><td>{p.last_active_at ? date(p.last_active_at) : 'No activity yet'}</td>{onEdit && <td>{p.id !== currentUserId ? <button className="secondary small" onClick={() => onEdit(p)}>Edit account</button> : <small>Your account</small>}</td>}</tr>)}</tbody></table>{!users.length && <div className="empty">No accounts in this company.</div>}</div>;
}
