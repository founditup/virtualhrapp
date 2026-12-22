'use client';

import { useEffect, useState } from 'react';
import { Building2, ShieldCheck, Clock3, CheckCircle2, RefreshCw } from 'lucide-react';
import { Bootstrap } from '@/lib/types';
import { Panel, Modal, Badge, api, date } from '@/components/ui';
import { IdentityEditor } from '@/components/admin/identity-editor';
import { UsageMetrics } from '@/components/admin/usage-metrics';
import { UsageUsers } from '@/components/admin/usage-users';
import { Brand } from '@/components/brand/brand';
import { Title } from '@/components/layout/page-title';
import { Metrics, UsageUser, Company } from '@/components/admin/types';
export function PlatformAdmin({
  data,
  go,
  logout
}: {
  data: Bootstrap;
  go: (url: string) => void;
  logout: () => Promise<void>;
}) {
  const [companies, setCompanies] = useState<Company[]>([]),
    [metrics, setMetrics] = useState<Metrics | null>(null),
    [selected, setSelected] = useState<Company | null>(null),
    [users, setUsers] = useState<UsageUser[]>([]),
    [identity, setIdentity] = useState<UsageUser | null>(null),
    [review, setReview] = useState<{
      company: Company;
      status: 'approved' | 'rejected';
    } | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState('pending'),
    [query, setQuery] = useState('');
  const load = async () => {
    setError('');
    try {
      const result = await api('platform/companies');
      setCompanies(result.companies);
      setMetrics(result.metrics);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const openUsers = async (company: Company) => {
    setBusy(true);
    setError('');
    try {
      const result = await api('platform/companies/' + company.id + '/users');
      setUsers(Array.isArray(result) ? result : result.users);
      setSelected(company);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (!data.user.is_platform_admin) return <div className="platform-page"><Panel title="Platform administrator access required"><p>Company administrator permissions do not grant platform access.</p><button className="secondary" onClick={() => go('/provider')}>Return to workspace</button></Panel></div>;
  const visible = companies.filter(c => (filter === 'all' || c.approval_status === filter) && c.name.toLowerCase().includes(query.toLowerCase()));
  return <div className="platform-page"><header className="platform-header"><Brand /><div><ShieldCheck size={17} /><strong>Platform administration</strong></div><div className="button-row"><button className="secondary small" onClick={() => go('/provider')}>Workspace</button><button className="secondary small" onClick={logout}>Sign out</button></div></header><main><div className="admin-visual-heading"><div><Title title="Companies & access" subtitle="Review company registrations and manage platform-wide identities." action={<button className="secondary" disabled={busy} onClick={load}><RefreshCw size={16} />Refresh</button>} /></div><img src="/images/hr-team.webp" alt="" width={1200} height={800} className="admin-team-image" /></div>{error && <div className="error" role="alert">{error}</div>}{metrics && <><div className="platform-totals"><span><Building2 size={16} />{metrics.total_companies ?? companies.length} companies</span><span><Clock3 size={16} />{metrics.pending_companies ?? companies.filter(c => c.approval_status === 'pending').length} awaiting approval</span></div><UsageMetrics metrics={metrics} /></>}<div className="filter-toolbar"><input aria-label="Search companies" placeholder="Search companies" value={query} onChange={e => setQuery(e.target.value)} /><label>Approval status<select value={filter} onChange={e => setFilter(e.target.value)}><option value="pending">Pending approval</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All companies</option></select></label></div><Panel title="Company registrations"><div className="table-scroll"><table><thead><tr><th>Company</th><th>Status</th><th>Accounts</th><th>Active today</th><th>Active · 7 days</th><th>Active · 30 days</th><th>Actions</th></tr></thead><tbody>{visible.map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>Registered {date(c.created_at)}</small>{c.approval_reason && <small>{c.approval_reason}</small>}</td><td><Badge>{c.approval_status}</Badge></td><td>{c.total_users}</td><td>{c.daily_active_users}</td><td>{c.weekly_active_users}</td><td>{c.monthly_active_users}</td><td><div className="button-row"><button className="secondary small" disabled={busy} onClick={() => openUsers(c)}>Users & usage</button>{c.approval_status !== 'approved' && <button className="primary small" onClick={() => setReview({
                      company: c,
                      status: 'approved'
                    })}>Approve</button>}{c.approval_status !== 'rejected' && <button className="secondary small" onClick={() => setReview({
                      company: c,
                      status: 'rejected'
                    })}>{c.approval_status === 'approved' ? 'Revoke approval' : 'Reject'}</button>}</div></td></tr>)}</tbody></table>{!visible.length && <div className="empty"><CheckCircle2 size={28} /><h3>No matching companies</h3><p>Change the status filter to see other registrations.</p></div>}</div></Panel></main>{review && <Modal title={(review.status === 'approved' ? 'Approve ' : 'Reject ') + review.company.name} onClose={() => setReview(null)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await api('platform/companies/' + review.company.id, 'PATCH', {
            status: review.status,
            reason: String(new FormData(e.currentTarget).get('reason') ?? ''),
            version: review.company.approval_version
          });
          setReview(null);
          await load();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}><p>{review.status === 'approved' ? 'This enables workspace access for the company’s users.' : 'This blocks business workspace access for the company’s users.'}</p>{error && <div className="error" role="alert">{error}</div>}<label>Review note<textarea name="reason" required={review.status === 'rejected'} maxLength={1000} rows={4} /><small>The company can see this note.</small></label><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Confirm ' + (review.status === 'approved' ? 'approval' : 'rejection')}</button></form></Modal>}{selected && !identity && <Modal title={selected.name + ' · Users & usage'} onClose={() => setSelected(null)}><p className="usage-note">Recorded interactions per user for UTC calendar windows. Account changes are recorded in the audit log.</p><UsageUsers users={users} onEdit={setIdentity} currentUserId={data.user.id} /></Modal>}{identity && <IdentityEditor person={identity} endpoint={'platform/users/' + identity.id} onClose={() => setIdentity(null)} onSaved={() => {
      if (selected) openUsers(selected);
      load();
    }} />}</div>;
}
