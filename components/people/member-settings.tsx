'use client';

import { useState, useEffect } from 'react';
import { Plus, Copy, ShieldCheck } from 'lucide-react';
import { Person } from '@/lib/types';
import { Panel, Modal, Badge, api, date } from '@/components/ui';
import { IdentityEditor } from '@/components/admin/identity-editor';
import { TenantUsage } from '@/components/admin/tenant-usage';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
export function MemberSettings({
  data,
  mutate,
  busy,
  revision
}: Props) {
  const [members, setMembers] = useState<Person[]>([]),
    [open, setOpen] = useState(false),
    [selected, setSelected] = useState<Person | null>(null),
    [link, setLink] = useState(''),
    [error, setError] = useState(''),
    [identity, setIdentity] = useState<Person | null>(null),
    [identityRevision, setIdentityRevision] = useState(0);
  useEffect(() => {
    api('members').then(setMembers).catch(e => setError(e.message));
  }, [revision, identityRevision]);
  if (data.user.role !== 'delivery') return <Panel title="Administrator access required"><p>Contact your workspace administrator.</p></Panel>;
  return <><Title title="People & settings" subtitle="Manage identities, company access and one-time account invitations." action={<button className="primary" onClick={() => setOpen(true)}><Plus size={17} />Invite member</button>} />{error && <div className="error">{error}</div>}<div className="iam-summary"><ShieldCheck size={24} /><div><strong>{data.tenant.name}</strong><p>Workspace identity and access management · Roles and account access are enforced by the server.</p></div></div><Panel title="Members"><div className="table-scroll"><table><thead><tr><th>Member</th><th>Role</th><th>Company</th><th>Access</th><th>Actions</th></tr></thead><tbody>{members.map(p => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.email}</small></td><td>{p.role}</td><td>{data.clients.find(c => c.id === p.client_id)?.title || 'Internal workspace'}</td><td><Badge>{p.activated ? p.active ? 'Active' : 'Deactivated' : p.invitation_expires_at ? 'Invitation pending' : 'Invitation required'}</Badge>{p.invitation_expires_at && <small>Link expires {date(p.invitation_expires_at)}</small>}</td><td>{p.id !== data.user.id && (!p.is_platform_admin || data.user.is_platform_admin) && <div className="button-row"><button className="secondary small" onClick={() => setIdentity(p)}>Edit account</button><button className="secondary small" onClick={() => setSelected(p)}>Edit access</button>{p.invitation_expires_at && <button className="link" disabled={busy} onClick={() => mutate('members/' + p.id + '/revoke', 'POST', {}, 'Invitation revoked')}>Revoke invitation</button>}{<button className="link" onClick={async () => {
                    const r = await mutate('members/' + p.id + '/reset', 'POST', {}, 'Access link created');
                    if (r) setLink(r.inviteUrl);
                  }}>New access link</button>}</div>}</td></tr>)}</tbody></table></div></Panel><TenantUsage revision={revision + identityRevision} />{identity && <IdentityEditor person={identity} endpoint={'members/' + identity.id + '/identity'} onClose={() => setIdentity(null)} onSaved={() => setIdentityRevision(n => n + 1)} />}<Panel title="Organization settings" className="settings-panel"><form className="form" onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        mutate('settings', 'PATCH', {
          name: f.get('name'),
          timezone: f.get('timezone'),
          sla_hours: Number(f.get('sla_hours'))
        }, 'Workspace settings saved');
      }}><div className="two-col"><label>Organization name<input name="name" defaultValue={data.tenant.name} required /></label><label>Timezone<input name="timezone" defaultValue={data.tenant.timezone} required /></label><label>Default service target (hours)<input name="sla_hours" type="number" min={1} max={720} defaultValue={data.tenant.sla_hours} required /></label></div><button className="primary" disabled={busy}>Save settings</button></form></Panel>{open && <Modal title="Invite a workspace member" onClose={() => setOpen(false)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const r = await mutate('members', 'POST', {
          name: f.get('name'),
          email: f.get('email'),
          role: f.get('role'),
          employee_id: f.get('employee_id') || null,
          client_id: f.get('client_id') || null
        }, 'Invitation created');
        if (r) {
          setOpen(false);
          setLink(r.inviteUrl);
        }
      }}><label>Full name<input name="name" required /></label><label>Work email<input name="email" type="email" required /></label><label>Employee ID<input name="employee_id" maxLength={100} /></label><label>Role<select name="role"><option value="employee">Employee</option><option value="consultant">HR consultant</option><option value="specialist">Employee relations specialist</option><option value="delivery">Workspace administrator</option><option value="kiosk">Shared kiosk</option></select></label><label>Client organization<select name="client_id"><option value="">Internal workspace member</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label><p className="muted">You will receive a one-time activation link to share through your approved channel. No email is sent automatically.</p><button className="primary" disabled={busy}>Create invitation</button></form></Modal>}{selected && <Modal title={'Access for ' + selected.name} onClose={() => setSelected(null)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await mutate('members/' + selected.id, 'PATCH', {
          role: f.get('role'),
          active: f.get('active') === 'on',
          client_id: f.get('client_id') || null
        }, 'Access updated; existing sessions revoked')) setSelected(null);
      }}><label>Role<select name="role" defaultValue={selected.role}>{['employee', 'consultant', 'specialist', 'delivery', 'kiosk'].map(r => <option key={r}>{r}</option>)}</select></label><label>Client<select name="client_id" defaultValue={selected.client_id ?? ''}><option value="">Internal workspace member</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label className="checkbox"><input name="active" type="checkbox" defaultChecked={selected.active} disabled={!selected.activated} />Account enabled</label>{!selected.activated && <small>The member must accept an invitation before access can be enabled.</small>}<button className="primary" disabled={busy}>Save access</button></form></Modal>}{link && <Modal title="Share this one-time access link" onClose={() => setLink('')}><p>The recipient can set their own password. This link is shown only now.</p><textarea className="invitation-link" readOnly value={link} aria-label="Invitation link" rows={4} /><button className="primary" onClick={() => navigator.clipboard.writeText(link).catch(() => setError('Select and copy the link manually.'))}><Copy size={16} />Copy link</button></Modal>}</>;
}
