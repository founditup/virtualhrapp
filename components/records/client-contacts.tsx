'use client';

import { useState } from 'react';
import { Plus, Users, Phone, Video, MessageSquare } from 'lucide-react';
import { Bootstrap, Entity, Mutation } from '@/lib/types';
import { Modal, Avatar } from '@/components/ui';
import { Props } from '@/components/shared/module-types';
export function ClientContacts({
  client,
  data,
  busy,
  mutate,
  startCall,
  go,
  onClose,
  onLink
}: {
  client: Entity;
  data: Bootstrap;
  busy: boolean;
  mutate: Mutation;
  startCall: Props['startCall'];
  go: Props['go'];
  onClose: () => void;
  onLink: (url: string) => void;
}) {
  const [inviting, setInviting] = useState(false);
  const contacts = data.people.filter(p => p.client_id === client.id && p.id !== data.user.id && p.role !== 'kiosk');
  return <Modal title={client.title + ' · Contacts'} onClose={onClose}><p className="client-contact-intro">Message or call a person in this company directly. Contacts need an activated Octifex account to receive calls.</p>{contacts.map(p => <div className="client-contact-card" key={p.id}><div className="person"><Avatar name={p.name} person={p} /><div><strong>{p.name}</strong><p>{p.online ? 'Online now' : p.job_title || p.role}</p></div></div><div className="button-row"><button disabled={busy} className="secondary small" onClick={async () => {
          const r = await mutate('conversations', 'POST', {
            title: client.title + ' · ' + p.name,
            participants: [p.id]
          }, 'Conversation opened');
          if (r) {
            onClose();
            go('/provider/inbox?conversation=' + r.id);
          }
        }}><MessageSquare size={15} />Message</button><button disabled={busy} className="secondary small" onClick={() => startCall(p.id, 'audio')}><Phone size={15} />Voice call</button><button disabled={busy} className="primary small" onClick={() => startCall(p.id, 'video')}><Video size={15} />Video call</button></div></div>)}{!contacts.length && <div className="empty"><Users size={28} /><h3>No active contacts yet</h3><p>Invite your customer to this company to start messaging and calling.</p></div>}{data.user.role === 'delivery' ? <>{!inviting ? <button className="primary" onClick={() => setInviting(true)}><Plus size={16} />Invite customer contact</button> : <form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const r = await mutate('members', 'POST', {
          name: f.get('name'),
          email: f.get('email'),
          role: 'employee',
          employee_id: null,
          client_id: client.id
        }, 'Customer invitation created');
        if (r) {
          onClose();
          onLink(r.inviteUrl);
        }
      }}><label>Contact name<input name="name" required maxLength={200} defaultValue={client.contact_name} /></label><label>Work email<input name="email" type="email" required maxLength={254} defaultValue={client.contact_email} /></label><p className="muted">Creates customer access for {client.title}. The contact can use their employee workspace and connect with HR.</p><div className="button-row"><button className="primary" disabled={busy}>Create invitation</button><button type="button" className="secondary" onClick={() => setInviting(false)}>Cancel</button></div></form>}</> : <p className="muted">A workspace administrator can invite additional customer contacts.</p>}</Modal>;
}
