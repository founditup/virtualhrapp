'use client';

import { useState, useEffect } from 'react';
import { Plus, Lock, FileText } from 'lucide-react';
import { Entity } from '@/lib/types';
import { Panel, Badge, api, date } from '@/components/ui';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
export function RequestList({
  go,
  revision,
  newRequest,
  search = ''
}: Props & {
  newRequest: () => void;
  search?: string;
}) {
  const [rows, setRows] = useState<Entity[]>([]),
    [q, setQ] = useState(search),
    [offset, setOffset] = useState(0),
    [status, setStatus] = useState(''),
    [total, setTotal] = useState(0),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  useEffect(() => setQ(search), [search]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    api('requests?q=' + encodeURIComponent(q) + '&offset=' + offset + '&status=' + encodeURIComponent(status)).then(r => {
      if (active) {
        setRows(r.items);
        setTotal(r.total);
        setError('');
      }
    }).catch(e => active && setError(e.message)).finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, offset, status, revision]);
  return <><Title title="Service requests" subtitle="Every request, owner and deadline in one service queue." action={<button className="primary" onClick={newRequest}><Plus size={17} />New request</button>} /><div className="filter-toolbar"><input aria-label="Search service requests" placeholder="Search by subject or request number" value={q} onChange={e => {
        setQ(e.target.value);
        setOffset(0);
      }} /><select aria-label="Filter request status" value={status} onChange={e => {
        setStatus(e.target.value);
        setOffset(0);
      }}><option value="">All statuses</option>{['Open', 'In progress', 'Needs your reply', 'Waiting on client', 'Client approval', 'Resolved', 'Closed'].map(s => <option key={s}>{s}</option>)}</select></div>{error && <div className="error">{error}</div>}<Panel>{loading ? <p className="muted">Loading requests…</p> : rows.length ? <div className="table-scroll"><table><thead><tr><th>Request</th><th>Raised by</th><th>Client / owner</th><th>Due</th><th>Status</th></tr></thead><tbody>{rows.map(r => <tr key={r.id} tabIndex={0} onClick={() => go('/requests/' + r.id)} onKeyDown={e => e.key === 'Enter' && go('/requests/' + r.id)}><td><strong>{r.sealed && <Lock size={14} />} {r.title}</strong><small>HR-{r.number} · {r.category}{r.unread ? ' · ' + r.unread + ' unread' : ''}</small></td><td>{r.employee_name}</td><td><strong>{r.client_name || 'Internal'}</strong><small>{r.owner_name || 'Unassigned'}</small></td><td className={!['Resolved', 'Closed'].includes(r.status) && +new Date(r.due_at) < Date.now() ? 'danger-text' : ''}>{date(r.due_at)}</td><td><Badge>{r.status}</Badge></td></tr>)}</tbody></table></div> : <div className="empty"><FileText size={32} /><h3>No service requests</h3><p>{q || status ? 'No requests match these filters.' : 'New requests will appear here when submitted.'}</p></div>}<div className="pagination"><small>{total} requests</small><div className="button-row"><button className="secondary small" disabled={!offset} onClick={() => setOffset(o => Math.max(0, o - 50))}>Previous</button><button className="secondary small" disabled={offset + 50 >= total} onClick={() => setOffset(o => o + 50)}>Next</button></div></div></Panel></>;
}
