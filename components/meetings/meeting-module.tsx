'use client';

import { useState, useEffect } from 'react';
import { Plus, CalendarDays, Lock } from 'lucide-react';
import { Entity, Person } from '@/lib/types';
import { Panel, Modal, Badge, api, date } from '@/components/ui';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
import { iso, localDate } from '@/components/shared/date-input';
export function MeetingModule({
  data,
  mutate,
  busy,
  revision,
  startCall,
  initiallyCreate = false
}: Props & {
  initiallyCreate?: boolean;
}) {
  const [rows, setRows] = useState<Entity[]>([]),
    [selected, setSelected] = useState<Entity | null | undefined>(initiallyCreate ? null : undefined),
    [error, setError] = useState(''),
    [mode, setMode] = useState('Video');
  useEffect(() => {
    api('meetings').then(setRows).catch(e => setError(e.message));
  }, [revision]);
  const open = (r: Entity | null) => {
    setSelected(r);
    setMode(r?.mode ?? 'Video');
  };
  return <><Title title="Meetings" subtitle={'Schedule private or shared conversations. Times below use ' + Intl.DateTimeFormat().resolvedOptions().timeZone + '.'} action={<button className="primary" onClick={() => open(null)}><Plus size={17} />Schedule meeting</button>} />{error && <div className="error">{error}</div>}{rows.length ? <div className="meeting-grid">{rows.map(m => <Panel key={m.id} title={m.title} action={<Badge>{m.status}</Badge>}><p><CalendarDays size={17} /> {date(m.starts_at)} – {new Date(m.ends_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}</p><p>{m.mode}{m.site_name ? ' · ' + m.site_name : ''}{m.private ? ' · Private' : ''}</p><p>{m.attendees?.map((p: Person) => p.name).join(', ')}</p>{m.agenda && <div className="answer">{m.agenda}</div>}<div className="button-row">{(m.organizer_id === data.user.id || data.user.role === 'delivery' && !m.private) && <button className="secondary small" onClick={() => open(m)}>Edit meeting</button>}{m.status === 'Scheduled' && m.mode !== 'In person' && m.attendees?.some((p: Person) => p.id === data.user.id) && m.attendees.length === 2 && <button className="primary small" onClick={() => startCall(m.attendees.find((p: Person) => p.id !== data.user.id).id, m.mode === 'Audio' ? 'audio' : 'video')}>Open call room</button>}</div></Panel>)}</div> : <Panel><div className="empty"><CalendarDays size={34} /><h3>No meetings scheduled</h3><p>Add your first meeting and invite members of your workspace.</p></div></Panel>}{selected !== undefined && <Modal title={selected ? 'Edit meeting' : 'Schedule meeting'} onClose={() => setSelected(undefined)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          body = {
            title: f.get('title'),
            starts_at: iso(f.get('starts_at')),
            ends_at: iso(f.get('ends_at')),
            participants: f.getAll('participants'),
            mode,
            site_id: mode === 'In person' ? f.get('site_id') || null : null,
            client_id: f.get('client_id') || null,
            private: f.get('private') === 'on',
            agenda: f.get('agenda'),
            status: f.get('status') || 'Scheduled',
            ...(selected ? {
              version: selected.version
            } : {})
          };
        if (await mutate('meetings' + (selected ? '/' + selected.id : ''), selected ? 'PATCH' : 'POST', body, 'Meeting saved')) setSelected(undefined);
      }}><label>Title<input name="title" required defaultValue={selected?.title} /></label><div className="two-col"><label>Starts<input name="starts_at" type="datetime-local" required defaultValue={localDate(selected?.starts_at)} /></label><label>Ends<input name="ends_at" type="datetime-local" required defaultValue={localDate(selected?.ends_at)} /></label></div><label>Format<select value={mode} onChange={e => setMode(e.target.value)}><option>Video</option><option>Audio</option><option>In person</option></select></label>{mode === 'In person' && <label>HR site<select name="site_id" required defaultValue={selected?.site_id ?? ''}><option value="">Choose a site</option>{data.sites.map(s => <option key={s.id} value={s.id}>{s.title} · {s.consultant_name}</option>)}</select><small>Include the site’s consultant and select one of its configured working days.</small></label>}<fieldset><legend>Participants</legend><div className="participant-list">{data.people.filter(p => p.id !== data.user.id).map(p => <label className="checkbox" key={p.id}><input name="participants" type="checkbox" value={p.id} defaultChecked={selected?.attendees?.some((a: Person) => a.id === p.id)} />{p.name}<small>{p.role}</small></label>)}{data.people.filter(p => p.id !== data.user.id).length === 0 && <p className="muted">Invite workspace members before scheduling a meeting.</p>}</div></fieldset><small>Built-in call rooms support two participants. Group meetings can be scheduled; group calling is not available.</small>{['delivery', 'consultant', 'specialist'].includes(data.user.role) && <label>Client<select name="client_id" defaultValue={selected?.client_id ?? ''}><option value="">No client</option>{data.clients.map(cl => <option key={cl.id} value={cl.id}>{cl.title}</option>)}</select></label>}<label className="checkbox"><input type="checkbox" name="private" defaultChecked={selected?.private ?? true} /><Lock size={15} />Private meeting</label><label>Agenda<textarea name="agenda" rows={3} defaultValue={selected?.agenda} /></label>{selected && <label>Status<select name="status" defaultValue={selected.status}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></label>}<button className="primary" disabled={busy}>Save meeting</button></form></Modal>}</>;
}
