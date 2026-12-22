'use client';

import { useEffect, useState, useRef } from 'react';
import { Building2, ShieldCheck, ArrowRight, Users } from 'lucide-react';
import { api } from './ui';
import { Brand } from './brand/brand';
export type AuthState = {
  setupAvailable?: boolean;
  signupAvailable?: boolean;
  demoAccounts?: {
    name: string;
    email: string;
    role: string;
  }[];
  demoPassword?: string;
};
type Invitation = {
  name: string;
  email: string;
  role: string;
  organization: string;
  expires_at: string;
};
export default function Authentication({
  state,
  path,
  error,
  onError,
  onSuccess
}: {
  state: AuthState;
  path: string;
  error: string;
  onError: (s: string) => void;
  onSuccess: () => Promise<void>;
}) {
  const [mode, setMode] = useState(path === '/signup' ? 'signup' : 'login'),
    [busy, setBusy] = useState(false),
    [token, setToken] = useState(''),
    [invitation, setInvitation] = useState<Invitation | null>(null),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState('');
  const readInvite = useRef(false);
  const invite = path === '/invite',
    creating = mode === 'signup';
  useEffect(() => {
    setMode(path === '/signup' ? 'signup' : 'login');
  }, [path]);
  useEffect(() => {
    if (!invite || readInvite.current) return;
    readInvite.current = true;
    const value = window.location.hash.slice(1);
    if (!value) {
      onError('This invitation link is incomplete. Ask your administrator for a new link.');
      return;
    }
    setToken(value);
    window.history.replaceState({}, '', window.location.pathname);
    api('auth/invitation', 'POST', {
      token: value
    }).then(setInvitation).catch(e => onError(e.message));
  }, [invite]);
  const switchMode = (next: string) => {
    setMode(next);
    setPassword('');
    setConfirm('');
    onError('');
    window.history.replaceState({}, '', next === 'signup' ? '/signup' : '/login');
  };
  const demo = Boolean(state.demoAccounts?.length && state.demoPassword);
  return <div className="login-page auth-page"><aside className="login-story"><img className="auth-story-photo" src="/images/workplace-team.webp" srcSet="/images/workplace-team-mobile.webp 640w, /images/workplace-team.webp 1400w" sizes="(max-width:800px) calc(100vw - 48px), 50vw" alt="Colleagues collaborating with laptops around a shared office table" width={1400} height={934} fetchPriority="high" /><Brand /><div className="auth-story-content"><span className="eyebrow">YOUR PEOPLE. ONE WORKSPACE.</span><h1>A human touch.<br />Every step of the way.</h1><p>Your questions, your growth, your peace of mind.<br />Your HR team is right here.</p><div className="auth-promises"><span><Building2 size={18} />A private workspace for your company</span><span><Users size={18} />Your team, clients and conversations</span><span><ShieldCheck size={18} />Access managed by your administrator</span></div></div><small>Octifex Virtual HR · Secure workspace</small></aside><main className="login-form"><Brand /><img className="auth-mobile-image" src="/images/workplace-team.webp" srcSet="/images/workplace-team-mobile.webp 640w, /images/workplace-team.webp 1400w" sizes="(max-width:800px) calc(100vw - 48px), 50vw" alt="Colleagues working together in a shared office" width={1400} height={934} />{!invite && <div className="auth-tabs" aria-label="Account access"><button type="button" className={!creating ? 'active' : ''} onClick={() => switchMode('login')}>Sign in</button>{state.signupAvailable && <button type="button" className={creating ? 'active' : ''} onClick={() => switchMode('signup')}>Sign up</button>}</div>}<h1>{invite ? 'Join your team' : creating ? 'Create your company workspace' : 'Welcome back'}</h1><p>{invite ? invitation ? 'You’re invited to ' + invitation.organization + '. Set your password to get started.' : 'Checking your invitation…' : creating ? 'Create your administrator account and submit your company for platform approval.' : 'Sign in to your HR workspace.'}</p>{error && <div className="error" role="alert">{error}</div>}{invite && invitation && <div className="auth-invitation"><strong>{invitation.name}</strong><span>{invitation.email}</span><small>{invitation.role} · {invitation.organization}</small></div>}
 <form className="form" onSubmit={async e => {
        e.preventDefault();
        onError('');
        if ((creating || invite) && password !== confirm) {
          onError('Passwords do not match.');
          return;
        }
        setBusy(true);
        const f = new FormData(e.currentTarget);
        try {
          await api(invite ? 'auth/accept' : creating ? 'auth/signup' : 'auth/login', 'POST', invite ? {
            token,
            password
          } : creating ? {
            organization: f.get('organization'),
            name: f.get('name'),
            email: email.trim(),
            password,
            timezone: f.get('timezone')
          } : {
            email: email.trim(),
            password
          });
          await onSuccess();
        } catch (e) {
          onError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}>
 {creating && !invite && <><label>Company name<input name="organization" required maxLength={160} autoComplete="organization" placeholder="Your company" /></label><label>Your full name<input name="name" required maxLength={200} autoComplete="name" /></label><label>Workspace timezone<input name="timezone" required defaultValue={Intl.DateTimeFormat().resolvedOptions().timeZone} maxLength={100} /><small>Used for meetings and service targets.</small></label></>}
 {!invite && <label>Work email<input type="email" name="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" maxLength={254} /></label>}<label>{creating || invite ? 'Create password' : 'Password'}<input type="password" name="password" required value={password} onChange={e => setPassword(e.target.value)} minLength={creating || invite ? 14 : 1} maxLength={128} autoComplete={creating || invite ? 'new-password' : 'current-password'} /></label>{(creating || invite) && <><small>Use at least 14 characters.</small><label>Confirm password<input type="password" required value={confirm} onChange={e => setConfirm(e.target.value)} minLength={14} maxLength={128} autoComplete="new-password" /></label></>}
 <button className="primary" disabled={busy || invite && !invitation || creating && !state.signupAvailable}>{busy ? 'Please wait…' : invite ? 'Accept invitation' : creating ? 'Create account & request approval' : 'Sign in'}<ArrowRight size={16} /></button></form>
 {creating ? <p className="muted login-help">Joining an existing company? Ask its administrator for an invitation. Signing up creates a separate workspace that requires platform approval.</p> : !invite && <p className="muted login-help">Need access or a password reset? Ask your workspace administrator for a one-time access link.</p>}{invite && <a className="link auth-back" href="/login">Back to sign in</a>}
 {demo && !invite && !creating && <details className="demo-accounts" open><summary>Demo accounts <span>{state.demoAccounts!.length} accounts</span></summary><p>Sample workspace only. Choose an account to fill the sign-in form.</p><div className="demo-password">Password: <code>{state.demoPassword}</code></div>{state.demoAccounts!.map(account => <button type="button" className="demo-account" key={account.email} onClick={() => {
          setEmail(account.email);
          setPassword(state.demoPassword!);
          onError('');
        }}><span><strong>{account.name}</strong><small>{account.email}</small></span><span>{account.role}</span></button>)}<small>For calls, use two different browser profiles so each person has their own session.</small></details>}
 </main></div>;
}
