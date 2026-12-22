'use client';

import { useState, useEffect, useCallback } from 'react';
import { Video, Phone, Lock, ChevronLeft } from 'lucide-react';
import { Entity } from '@/lib/types';
import { Panel, Modal, Avatar, Badge, Loading, api, date } from '@/components/ui';
import { Props } from '@/components/shared/module-types';
export function RequestDetail({
  id,
  data,
  mutate,
  busy,
  go,
  startCall,
  revision
}: Props & {
  id: string;
}) {
  const [detail, setDetail] = useState<any>(null),
    [tab, setTab] = useState('Conversation'),
    [reply, setReply] = useState(''),
    [edit, setEdit] = useState(false),
    [error, setError] = useState(''),
    [older, setOlder] = useState<Entity[]>([]);
  const staff = ['delivery', 'consultant', 'specialist'].includes(data.user.role);
  const load = useCallback(async () => {
    try {
      setDetail(await api('requests/' + id));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);
  useEffect(() => {
    load();
    api('requests/' + id + '/read', 'POST', {}).catch(() => {});
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 5000);
    return () => clearInterval(t);
  }, [load, revision]);
  if (error) return <Panel title="Request unavailable"><p>{error}</p><button className="link" onClick={() => go('/requests')}>Back to service requests</button></Panel>;
  if (!detail) return <Loading />;
  const r = detail.request,
    peer = r.employee_id === data.user.id ? r.owner_id : r.employee_id;
  const allMessages = [...older, ...detail.messages].filter((m, i, a) => a.findIndex(x => x.id === m.id) === i);
  return <><div className="breadcrumbs"><button className="link" onClick={() => go(staff ? '/provider/requests' : '/requests')}><ChevronLeft size={16} />Service requests</button><span>/</span><strong>HR-{r.number}</strong></div><div className="request-heading"><div><div className="button-row"><Badge>{r.status}</Badge><Badge>{r.priority}</Badge>{r.sealed && <Badge>Sealed case</Badge>}</div><h1>{r.title}</h1><p>Raised by {r.employee_name} · {r.owner_name ? 'Owned by ' + r.owner_name : 'Awaiting assignment'}</p></div><div className="button-row">{peer && peer !== data.user.id && <><button className="secondary" onClick={() => startCall(peer, 'audio')}><Phone size={17} />Audio call</button><button className="secondary" onClick={() => startCall(peer)}><Video size={17} />Video call</button></>}{staff && <button className="primary" onClick={() => setEdit(true)}>Manage request</button>}</div></div><div className="detail-grid"><Panel className="conversation-panel"><div className="tabs">{['Conversation', ...(staff ? ['Internal notes'] : []), 'Files', 'Activity'].map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div><div className="conversation-content">{tab === 'Activity' ? detail.activity.map((a: any, i: number) => <div className="list-row" key={i}><div><strong>{a.action}</strong><small>{a.name} · {date(a.created_at)}</small></div></div>) : tab === 'Files' ? <>{detail.documents.map((d: Entity) => <div className="list-row" key={d.id}><strong>{d.title}</strong><a className="link" href={'/api/documents/' + d.id}>Download</a></div>)}{!detail.documents.length && <p className="muted">No documents attached to this request.</p>}<button className="secondary" onClick={() => go('/documents')}>Open document vault</button></> : <>{detail.hasMore && <button className="secondary small" onClick={async () => {
              const before = older[0]?.id ?? detail.messages[0]?.id;
              if (!before) return;
              const d = await api('requests/' + id + '?before=' + before);
              setOlder(m => [...d.messages, ...m]);
              if (!d.hasMore) setDetail((old: any) => ({
                ...old,
                hasMore: false
              }));
            }}>Load earlier messages</button>}{allMessages.filter(m => tab === 'Internal notes' ? m.internal : !m.internal).map(m => <div key={m.id} className={'message ' + (m.author_id === data.user.id ? 'outgoing' : '')}><Avatar name={m.author_name} /><div><div className="message-meta"><strong>{m.author_name}</strong> · {date(m.created_at)}</div><div className="bubble">{m.body}</div></div></div>)}<form className="reply-box" onSubmit={async e => {
              e.preventDefault();
              if (await mutate('requests/' + id + '/messages', 'POST', {
                body: reply,
                internal: tab === 'Internal notes'
              }, 'Message saved')) {
                setReply('');
                load();
              }
            }}><textarea aria-label="Reply" value={reply} onChange={e => setReply(e.target.value)} placeholder={tab === 'Internal notes' ? 'Private note for authorized consultants' : 'Write a reply'} required maxLength={10000} disabled={r.status === 'Closed'} /><div className="reply-footer"><small>{tab === 'Internal notes' ? 'Internal only' : r.status === 'Closed' ? 'Reopen this request to reply.' : 'Saved to this request’s conversation.'}</small><button className="primary" disabled={busy || r.status === 'Closed'}>Send reply</button></div></form></>}</div></Panel><div className="stack"><Panel title="Service details"><dl><dt>Due</dt><dd>{date(r.due_at)}</dd><dt>Client</dt><dd>{r.client_name || 'Internal'}</dd><dt>Category</dt><dd>{r.category}</dd><dt>Created</dt><dd>{date(r.created_at)}</dd></dl></Panel>{r.sealed && <Panel title="Restricted case"><Lock /><p style={{
            marginTop: 15
          }}>Only the employee and assigned specialist can open this case. It is excluded from other providers’ queues and shared task automations.</p></Panel>}</div></div>{edit && <Modal title="Manage service request" onClose={() => setEdit(false)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await mutate('requests/' + id, 'PATCH', {
          version: r.version,
          status: f.get('status'),
          owner_id: f.get('owner_id') || null,
          priority: f.get('priority'),
          due_at: new Date(String(f.get('due_at'))).toISOString()
        }, 'Request updated')) {
          setEdit(false);
          load();
        }
      }}><label>Status<select name="status" defaultValue={r.status}>{['Open', 'In progress', 'Needs your reply', 'Waiting on client', 'Client approval', 'Resolved', 'Closed'].map(s => <option key={s}>{s}</option>)}</select></label><label>Owner<select name="owner_id" defaultValue={r.owner_id ?? ''}><option value="">Unassigned</option>{data.people.filter(p => r.sealed ? p.role === 'specialist' : ['consultant', 'delivery', 'specialist'].includes(p.role)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Priority<select name="priority" defaultValue={r.priority}>{['Low', 'Normal', 'High', 'Urgent'].map(p => <option key={p}>{p}</option>)}</select></label><label>Due date<input name="due_at" type="datetime-local" defaultValue={new Date(+new Date(r.due_at) - new Date(r.due_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16)} required /></label><button className="primary" disabled={busy}>Save changes</button></form></Modal>}</>;
}
