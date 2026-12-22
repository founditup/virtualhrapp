'use client';

import { useState, useEffect } from 'react';
import { CalendarDays, Lock, Users, Check } from 'lucide-react';
import { Bootstrap, Entity, Mutation } from '@/lib/types';
import { Panel, Modal, Avatar, api } from '@/components/ui';
import { Brand } from '@/components/brand/brand';
export function Kiosk({
  data,
  mutate,
  error,
  logout
}: {
  data: Bootstrap;
  mutate: Mutation;
  error: string;
  logout: () => Promise<void>;
}) {
  const [site, setSite] = useState(data.sites[0]?.id ?? ''),
    [topic, setTopic] = useState('Salary or payroll'),
    [open, setOpen] = useState(false),
    [ticket, setTicket] = useState(''),
    [queue, setQueue] = useState<Entity[]>([]);
  useEffect(() => {
    const load = () => api('queue').then(setQueue).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!ticket) return;
    const t = setTimeout(() => {
      setTicket('');
      setOpen(false);
    }, 15000);
    return () => clearTimeout(t);
  }, [ticket]);
  const waiting = queue.filter(q => q.site_id === site),
    serving = waiting.find(q => q.status === 'Serving');
  return <div className="kiosk"><main><div className="kiosk-header"><Brand /><span>{data.tenant.name}</span></div><h1>Welcome. Check in with HR.</h1><p className="large-text">You won’t be asked for private details on this screen.</p><label className="kiosk-site">HR site<select value={site} onChange={e => setSite(e.target.value)}><option value="">Choose a site</option>{data.sites.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>{!data.sites.length && <Panel title="No HR sites configured"><p>Your administrator can add sites in the provider workspace.</p></Panel>}<div className="kiosk-options"><button className="hero" disabled={!site} onClick={() => setOpen(true)}><CalendarDays size={32} /><h2>I have a booking</h2><p>Enter your employee ID to join the check-in queue.</p></button><button className="panel" disabled={!site} onClick={() => setOpen(true)}><Users size={32} /><h2>Walk in</h2><p>Select a topic and receive a private queue number.</p></button></div><h3>What’s it about?</h3><div className="kiosk-topics">{['Salary or payroll', 'Leave', 'Letters and documents', 'Benefits and insurance', 'Something private'].map(t => <button className="secondary" key={t} disabled={!site} onClick={() => {
          setTopic(t);
          setOpen(true);
        }}>{t === 'Something private' && <Lock size={17} />} {t}</button>)}</div><p className="muted">Only queue numbers appear publicly. Private topics are never displayed.</p><button className="link" onClick={logout}>Sign out</button></main><aside><small>Now serving</small><b className="ticket-number">{serving ? 'A-' + serving.id : '—'}</b><div className="list-row"><span>Waiting</span><strong>{waiting.filter(q => q.status === 'Waiting').length} people</strong></div><div className="person inset"><Avatar name={data.sites.find(s => s.id === site)?.consultant_name ?? 'HR'} /><div><strong>{data.sites.find(s => s.id === site)?.consultant_name ?? 'HR team'}</strong><p>{data.sites.find(s => s.id === site)?.title ?? 'Select a site'}</p></div></div><p className="kiosk-bottom">Prefer not to wait? Use your employee workspace to message HR.</p></aside>{open && <Modal title={ticket ? 'You’re checked in' : 'Check in with HR'} onClose={() => setOpen(false)}>{ticket ? <div className="empty"><Check size={32} /><b className="ticket-number">{ticket}</b><p>This screen clears automatically in 15 seconds.</p></div> : <form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const result = await mutate('queue', 'POST', {
          site_id: site,
          topic,
          employee_id: String(f.get('employee_id') ?? '')
        }, 'Checked in');
        if (result) setTicket(result.ticket);
      }}>{error && <div className="error">{error}</div>}<label>Employee ID<input name="employee_id" required autoComplete="off" defaultValue={data.user.employee_id ?? ''} /></label><button className="primary">Check in</button></form>}</Modal>}</div>;
}
