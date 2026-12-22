'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Users, FileText } from 'lucide-react';
import { modules, Field } from '@/lib/catalog';
import { Entity } from '@/lib/types';
import { Panel, Modal, Badge, api, date } from '@/components/ui';
import { AccessLink } from '@/components/people/access-link';
import { ClientContacts } from '@/components/records/client-contacts';
import { QueueManager } from '@/components/kiosk/queue-manager';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
import { iso, localDate } from '@/components/shared/date-input';
export function RecordModule({
  kind,
  data,
  mutate,
  busy,
  revision,
  startCall,
  go
}: Props & {
  kind: string;
}) {
  const config = modules[kind];
  const [rows, setRows] = useState<Entity[]>([]),
    [total, setTotal] = useState(0),
    [offset, setOffset] = useState(0),
    [q, setQ] = useState(''),
    [archived, setArchived] = useState(false),
    [selected, setSelected] = useState<Entity | null | undefined>(undefined),
    [requests, setRequests] = useState<Entity[]>([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [contactClient, setContactClient] = useState<Entity | null>(null),
    [contactLink, setContactLink] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api('records/' + kind + '?q=' + encodeURIComponent(q) + '&offset=' + offset + '&archived=' + archived);
      setRows(r.items);
      setTotal(r.total);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [kind, q, offset, archived]);
  useEffect(() => {
    load();
  }, [load, revision]);
  useEffect(() => {
    if (kind === 'tasks') api('requests').then(r => setRequests(r.items.filter((r: Entity) => !r.sealed))).catch(e => setError(e.message));
  }, [kind, revision]);
  function field(f: Field) {
    const value = selected?.[f.name] ?? (f.name === 'sla_hours' ? 48 : f.name === 'timezone' ? data.tenant.timezone : f.name === 'weekdays' ? [1, 2, 3, 4, 5] : f.name === 'priority' ? 'Normal' : '');
    const options = f.type === 'user' ? data.people.filter(p => f.name !== 'consultant_id' || ['consultant', 'specialist', 'delivery'].includes(p.role)).map(p => [p.id, p.name]) : f.type === 'client' ? data.clients.map(c => [c.id, c.title]) : f.type === 'document' ? data.documents.filter(d => !d.request_id).map(d => [d.id, d.title]) : f.type === 'request' ? requests.map(r => [r.id, 'HR-' + r.number + ' · ' + r.title]) : f.type === 'select' ? f.options?.map(o => [o, o]) : null;
    return <label key={f.name}>{f.label}{options ? <select name={f.name} defaultValue={value} required={f.required}><option value="">{f.required ? 'Choose…' : 'None'}</option>{options.map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select> : <input name={f.name} required={f.required} defaultValue={f.type === 'date' ? localDate(value) : Array.isArray(value) ? value.join(',') : value} type={f.type === 'date' ? 'datetime-local' : f.type === 'email' ? 'email' : f.type === 'number' ? 'number' : 'text'} min={f.min} max={f.max} step={f.name === 'amount' ? '0.01' : '1'} maxLength={f.type === 'number' ? undefined : 200} />}</label>;
  }
  return <><Title title={config.title} subtitle={config.description} action={<button className="primary" onClick={() => setSelected(null)}><Plus size={17} />Add {config.singular}</button>} /><div className="filter-toolbar"><input aria-label={'Search ' + kind} placeholder={'Search ' + config.title.toLowerCase()} value={q} onChange={e => {
        setQ(e.target.value);
        setOffset(0);
      }} /><label className="checkbox"><input type="checkbox" checked={archived} onChange={e => {
          setArchived(e.target.checked);
          setOffset(0);
        }} />Show archived</label></div>{error && <div className="error">{error}</div>}<Panel>{loading ? <p className="muted">Loading…</p> : rows.length ? <div className="table-scroll"><table><thead><tr><th>{config.singular === 'client' ? 'Client' : 'Title'}</th><th>Details</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td><strong>{r.title}</strong><small>{r.description?.slice(0, 100)}</small></td><td>{r.client_id && <small>{data.clients.find(c => c.id === r.client_id)?.title ?? 'Client'}</small>}{(r.assignee_id || r.owner_id || r.consultant_id) && <small>{data.people.find(p => p.id === (r.assignee_id || r.owner_id || r.consultant_id))?.name ?? 'Assigned member'}</small>}{r.due_at && <small>Due {date(r.due_at)}</small>}{r.amount && <strong>{Number(r.amount).toLocaleString('en-IN', {
                    style: 'currency',
                    currency: r.currency
                  })}</strong>}{kind === 'clients' && <small>{r.contact_email || 'No contact email'}</small>}{kind === 'automations' && <small>{r.category} → {r.task_title}</small>}</td><td><Badge>{r.status}</Badge></td><td><div className="button-row">{kind === 'clients' && !r.archived && <button className="secondary small" onClick={() => setContactClient(r)}><Users size={14} />Contacts & calls</button>}<button className="secondary small" onClick={() => setSelected(r)}><Edit3 size={14} />Edit</button><button className="link" disabled={busy} onClick={() => mutate('records/' + kind + '/' + r.id, 'PATCH', {
                    version: r.version,
                    archived: !r.archived
                  }, r.archived ? 'Record restored' : 'Record archived')}>{r.archived ? 'Restore' : 'Archive'}</button></div></td></tr>)}</tbody></table></div> : <div className="empty"><FileText size={30} /><h3>{q ? 'No matches' : 'No ' + config.title.toLowerCase() + ' yet'}</h3><p>{q ? 'Try a different search.' : 'Add your first ' + config.singular + ' to get started.'}</p></div>}<div className="pagination"><small>{total} records</small><div className="button-row"><button className="secondary small" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - 50))}>Previous</button><button className="secondary small" disabled={offset + 50 >= total} onClick={() => setOffset(o => o + 50)}>Next</button></div></div></Panel>{contactClient && <ClientContacts client={contactClient} data={data} busy={busy} mutate={mutate} startCall={startCall} go={go} onClose={() => setContactClient(null)} onLink={setContactLink} />}{contactLink && <AccessLink link={contactLink} onClose={() => setContactLink('')} />}{kind === 'tasks' && <QueueManager mutate={mutate} revision={revision} />} {selected !== undefined && <Modal title={(selected ? 'Edit ' : 'Add ') + config.singular} onClose={() => setSelected(undefined)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          body: Record<string, unknown> = {
            title: f.get('title'),
            description: f.get('description'),
            status: f.get('status')
          };
        for (const field of config.fields) {
          const v = f.get(field.name);
          body[field.name] = field.type === 'date' ? iso(v) : field.type === 'number' ? v === '' ? null : Number(v) : field.type === 'weekdays' ? String(v).split(',').map(s => Number(s.trim())) : ['user', 'client', 'document', 'request'].includes(field.type ?? '') ? v || null : v;
        }
        if (selected) body.version = selected.version;
        const result = await mutate('records/' + kind + (selected ? '/' + selected.id : ''), selected ? 'PATCH' : 'POST', body);
        if (result) setSelected(undefined);
      }}><label>{kind === 'clients' ? 'Client name' : 'Title'}<input name="title" required maxLength={200} defaultValue={selected?.title} /></label><label>Description<textarea name="description" rows={3} maxLength={10000} defaultValue={selected?.description} /></label><label>Status<select name="status" defaultValue={selected?.status ?? config.statuses[0]}>{config.statuses.map(s => <option key={s}>{s}</option>)}</select></label><div className="two-col">{config.fields.map(field)}</div><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save ' + config.singular}</button></form></Modal>}</>;
}
