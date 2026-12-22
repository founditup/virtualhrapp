'use client';

import { useState, useEffect } from 'react';
import { Camera, LogOut, Trash2 } from 'lucide-react';
import { Bootstrap, Mutation } from '@/lib/types';
import { Avatar, Panel } from './ui';
export default function Profile({
  data,
  mutate,
  busy,
  logout
}: {
  data: Bootstrap;
  mutate: Mutation;
  busy: boolean;
  logout: () => Promise<void>;
}) {
  const [photo, setPhoto] = useState<string | null | undefined>(),
    [error, setError] = useState(''),
    [reading, setReading] = useState(false);
  useEffect(() => {
    setPhoto(undefined);
  }, [data.user.avatar_version]);
  return <><div className="page-title"><div><h1>Your profile</h1><p>Account identity and security.</p></div></div><div className="profile-grid"><Panel className="profile-identity"><div className="profile-photo-large">{photo ? <img src={photo} alt="New profile photo preview" /> : photo === null ? <span className="avatar">{data.user.name.split(' ').map(s => s[0]).slice(0, 2).join('')}</span> : <Avatar name={data.user.name} person={data.user} />}</div><h2>{data.user.name}</h2><p>{data.user.job_title || data.user.role}</p><p>{data.user.email}</p><dl><dt>Organization</dt><dd>{data.tenant.name}</dd><dt>Role</dt><dd>{data.user.role}</dd><dt>Employee ID</dt><dd>{data.user.employee_id || 'Not assigned'}</dd></dl><button className="secondary" disabled={busy} onClick={logout}><LogOut size={17} />Sign out</button></Panel><div className="stack"><Panel title="Edit profile"><form className="form" key={data.user.id} onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const result = await mutate('profile', 'PATCH', {
              name: f.get('name'),
              job_title: f.get('job_title'),
              bio: f.get('bio'),
              phone: f.get('phone'),
              ...(photo !== undefined ? {
                photo
              } : {})
            }, 'Profile updated');
            if (result) {
              setPhoto(undefined);
              setError('');
            }
          }}><div className="photo-actions"><label className="secondary photo-upload"><Camera size={17} />Add profile photo<input type="file" aria-label="Profile photo" accept="image/png,image/jpeg,image/webp" disabled={busy || reading} onChange={async e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setError('');
                  if (file.size > 2097152) {
                    setError('Choose a photo smaller than 2 MB.');
                    e.target.value = '';
                    return;
                  }
                  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
                    setError('Choose a PNG, JPEG or WebP photo.');
                    e.target.value = '';
                    return;
                  }
                  setReading(true);
                  try {
                    const encoded = await new Promise<string>((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onload = () => resolve(String(reader.result));
                      reader.onerror = () => reject(Error('Unable to read this file'));
                      reader.readAsDataURL(file);
                    });
                    setPhoto(encoded);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setReading(false);
                  }
                }} /></label>{(data.user.has_avatar || photo) && <button type="button" className="link" onClick={() => setPhoto(null)}><Trash2 size={15} />Remove photo</button>}</div><small>PNG, JPEG or WebP, up to 2 MB. Photos are cropped to a square.</small>{error && <div className="error" role="alert">{error}</div>}<label>Full name<input name="name" required maxLength={200} defaultValue={data.user.name} /></label><label>Job title<input name="job_title" maxLength={120} defaultValue={data.user.job_title ?? ''} /></label><label>Phone<input name="phone" type="tel" maxLength={50} defaultValue={data.user.phone ?? ''} /></label><label>About you<textarea name="bio" rows={3} maxLength={500} defaultValue={data.user.bio ?? ''} /></label><button className="primary" disabled={busy || reading}>{reading ? 'Reading photo…' : 'Save profile'}</button></form></Panel><Panel title="Change password"><form className="form" onSubmit={async e => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            if (await mutate('auth/password', 'POST', {
              current: f.get('current'),
              password: f.get('password')
            }, 'Password changed; other sessions signed out')) form.reset();
          }}><label>Current password<input type="password" name="current" autoComplete="current-password" required /></label><label>New password<input type="password" name="password" autoComplete="new-password" minLength={14} maxLength={128} required /></label><button className="primary" disabled={busy}>Change password</button></form></Panel></div></div></>;
}
