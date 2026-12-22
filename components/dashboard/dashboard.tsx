'use client';

import { useState, useEffect } from 'react';
import { FileText, CalendarDays, Video, Sparkles } from 'lucide-react';
import { Avatar, Badge, Panel, Loading, api, date } from '@/components/ui';
import { Entity } from '@/lib/types';
import { categories } from '@/lib/catalog';
import { Title } from '@/components/layout/page-title';
export function Dashboard({
  data,
  provider,
  analytics,
  newRequest,
  go,
  revision,
  startCall
}: any) {
  const [dashboard, setDashboard] = useState<any>(null),
    [error, setError] = useState(''),
    [question, setQuestion] = useState('');
  useEffect(() => {
    let alive = true;
    const load = () => api('dashboard').then(d => alive && setDashboard(d)).catch(e => alive && setError(e.message));
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [revision]);
  if (error) return <Panel title="Unable to load activity"><p>{error}</p></Panel>;
  if (!dashboard) return <Loading />;
  const {
    stats,
    priority,
    upcoming,
    tasks,
    categories: counts,
    unread
  } = dashboard;
  const consultant = data.people.find((p: any) => p.id !== data.user.id && ['consultant', 'delivery'].includes(p.role));
  const queue = <>{priority.length ? <div className="table-scroll"><table><thead><tr><th>Request</th><th>Client</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>{priority.map((r: Entity) => <tr key={r.id} tabIndex={0} onClick={() => go('/requests/' + r.id)} onKeyDown={e => e.key === 'Enter' && go('/requests/' + r.id)}><td><strong>{r.title}</strong><small>HR-{r.number}{r.sealed ? ' · Sealed' : ''}</small></td><td>{r.client_name || '—'}</td><td>{r.owner_name || 'Unassigned'}</td><td className={+new Date(r.due_at) < Date.now() ? 'danger-text' : ''}>{date(r.due_at)}</td><td><Badge>{r.status}</Badge></td></tr>)}</tbody></table></div> : <div className="empty"><FileText size={32} /><h3>No open requests</h3><p>New service requests will appear here as they arrive.</p><button className="primary" onClick={newRequest}>Create a request</button></div>}</>;
  if (analytics) return <><Title title="Analytics" subtitle="Calculated from service requests you are authorized to access." /><div className="stats">{[['Open requests', stats.open], ['Resolved', stats.resolved], ['Overdue', stats.overdue], ['SLA met', stats.sla_percent === null ? '—' : stats.sla_percent + '%']].map(([label, value]) => <Panel key={label}><small>{label}</small><b className="stat-value">{value}</b></Panel>)}</div><Panel title="Requests by category">{counts.length ? counts.map((r: any) => <div className="report-row" key={r.category}><strong>{r.category}</strong><div className="bar"><i style={{
            width: r.count / Math.max(1, stats.open + stats.resolved) * 100 + '%'
          }} /></div><span>{r.count}</span></div>) : <div className="empty">Analytics will populate when requests are created.</div>}</Panel></>;
  if (!provider) return <><div className="home-top"><section className="hero"><h1>Good morning, {data.user.name.split(' ')[0]}. How can HR help today?</h1><p className="hero-intro">Find approved policies or connect directly with your HR team.</p><form className="ask-box" onSubmit={e => {
          e.preventDefault();
          go('/assistant?q=' + encodeURIComponent(question));
        }}><Sparkles /><input value={question} onChange={e => setQuestion(e.target.value)} aria-label="Ask HR a question" placeholder="Ask about leave, benefits or policies" required /><button>Ask</button></form><div className="chips"><button onClick={newRequest}>New service request</button><button onClick={() => go('/messages')}>Message HR</button><button onClick={() => go('/book')}>Book time with HR</button><button onClick={() => go('/concern')}>Raise a confidential concern</button></div></section><Panel title="Your HR team">{consultant ? <><div className="person"><Avatar name={consultant.name} /><div><strong>{consultant.name}</strong><p>{consultant.online ? 'Online now' : 'HR consultant'}</p></div></div><div className="button-row" style={{
            marginTop: 24
          }}><button className="primary" onClick={() => go('/messages')}>Message HR</button><button className="secondary" onClick={() => startCall(consultant.id)}><Video size={18} />Video call</button></div></> : <p>Your administrator can invite HR consultants through People & settings.</p>}<div className="next-meeting"><small>Next meeting</small>{upcoming[0] ? <><strong>{upcoming[0].title}</strong><p>{date(upcoming[0].starts_at)}</p></> : <p>No meetings scheduled.</p>}<button className="link" onClick={() => go('/meetings')}>Open calendar</button></div></Panel></div><div className="home-bottom"><Panel title="Your requests" action={<button className="link" onClick={() => go('/requests')}>See all</button>}>{priority.length ? priority.slice(0, 3).map((r: Entity) => <button className="list-row" key={r.id} onClick={() => go('/requests/' + r.id)}><div><strong>{r.title}</strong><small>HR-{r.number}</small></div><Badge>{r.status}</Badge></button>) : <p>No requests yet.</p>}</Panel><Panel title="Documents" action={<button className="link" onClick={() => go('/documents')}>Open vault</button>}>{data.documents.length ? data.documents.slice(0, 3).map((d: Entity) => <div className="list-row" key={d.id}><strong>{d.title}</strong><a className="link" href={'/api/documents/' + d.id}>Download</a></div>) : <p>Your documents will appear here when uploaded by you or HR.</p>}</Panel><Panel title="Messages"><b className="stat-value">{unread}</b><p>Unread messages</p><button className="link" onClick={() => go('/messages')}>Open inbox</button></Panel></div></>;
  return <><small className="eyebrow">{new Date().toLocaleDateString('en-IN', {
        timeZone: data.tenant.timezone,
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })}</small><h1>Good morning, {data.user.name.split(' ')[0]}</h1><div className="daily-brief panel"><span className="spark-tile"><Sparkles /></span><div><h3>Your daily brief</h3><ul><li>{stats.open} open service requests; {stats.overdue} overdue.</li><li>{stats.due_today} requests are due today.</li><li>{unread} unread chat messages need your attention.</li></ul></div><div className="brief-actions"><button className="dark-button" onClick={() => go('/provider/requests')}>Review service requests</button><button className="secondary" onClick={() => go('/provider/inbox')}>Open inbox</button></div></div><div className="stats">{[['Open requests', stats.open, 'Live service queue'], ['Due today', stats.due_today, 'In your workspace timezone'], ['SLA met', stats.sla_percent === null ? '—' : stats.sla_percent + '%', 'Resolved before their deadline'], ['Unread messages', unread, 'Conversations you belong to']].map(([title, value, note]) => <Panel key={title}><small>{title}</small><b className="stat-value">{value}</b><small>{note}</small></Panel>)}</div><div className="provider-grid"><Panel title="Priority queue" action={<button className="link" onClick={() => go('/provider/requests')}>Open all requests</button>}>{queue}</Panel><div className="stack"><Panel title="Upcoming meetings">{upcoming.length ? upcoming.map((m: Entity) => <button key={m.id} className="list-row" onClick={() => go('/provider/meetings')}><div><strong>{m.title}</strong><small>{date(m.starts_at)}</small></div><Badge>{m.mode}</Badge></button>) : <div className="empty"><CalendarDays size={26} /><p>No upcoming meetings.</p><button className="link" onClick={() => go('/book')}>Schedule a meeting</button></div>}</Panel><Panel title="Open tasks">{tasks.length ? tasks.map((t: Entity) => <button className="list-row" key={t.id} onClick={() => go('/provider/tasks')}><div><strong>{t.title}</strong><small>{t.assignee_name || 'Unassigned'}</small></div><Badge>{t.status}</Badge></button>) : <p>No open tasks.</p>}</Panel></div></div></>;
}
