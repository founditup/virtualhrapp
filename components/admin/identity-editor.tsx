'use client';

import { useState } from 'react';
import { Person } from '@/lib/types';
import { Modal, api } from '@/components/ui';
export function IdentityEditor({
  person,
  endpoint,
  onClose,
  onSaved
}: {
  person: Person;
  endpoint: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [reset, setReset] = useState(false);
  return <Modal title={'Account details · ' + person.name} onClose={onClose}><form className="form" onSubmit={async e => {
      e.preventDefault();
      setError('');
      const f = new FormData(e.currentTarget);
      if (reset && f.get('password') !== f.get('confirm')) {
        setError('Passwords do not match.');
        return;
      }
      setBusy(true);
      try {
        await api(endpoint, 'PATCH', {
          name: f.get('name'),
          email: f.get('email'),
          ...(reset ? {
            password: f.get('password')
          } : {})
        });
        onSaved();
        onClose();
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    }}>{error && <div className="error" role="alert">{error}</div>}<label>Full name<input name="name" required maxLength={200} defaultValue={person.name} /></label><label>Email address<input name="email" type="email" required maxLength={254} defaultValue={person.email} /></label><label className="checkbox"><input type="checkbox" checked={reset} onChange={e => setReset(e.target.checked)} />Set a new password</label>{reset && <><label>New password<input name="password" type="password" required minLength={14} maxLength={128} autoComplete="new-password" /></label><label>Confirm new password<input name="confirm" type="password" required minLength={14} maxLength={128} autoComplete="new-password" /></label><small>Use at least 14 characters. Share the new password privately with the account owner.</small></>}<p className="access-link-status">Changing the email or password signs this user out of existing sessions. Their role and company access remain unchanged.</p><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save account details'}</button></form></Modal>;
}
