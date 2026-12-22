'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen, Menu, Search, Plus, LogOut, Home, FileText, MessageSquare, UserRound, Lock, Video, Phone, Check } from 'lucide-react';
import { AvatarProvider, Avatar, Badge, Panel, Modal, Loading, api, date } from './ui';
import { Bootstrap, Mutation } from '@/lib/types';
import { modules, categories } from '@/lib/catalog';
import dynamic from 'next/dynamic';
import { Brand } from './brand/brand';
import { Title } from './layout/page-title';
import { NavIcon } from './navigation/nav-icon';
import { Dashboard } from './dashboard/dashboard';
export { Brand } from './brand/brand';
export { Title } from './layout/page-title';
import Authentication, { AuthState } from './authentication';
const CallScreen = dynamic(() => import('./call'), {
  loading: Loading
});
const ApprovalWaiting = dynamic(() => import('./admin/approval-waiting').then(m => m.ApprovalWaiting), {
  loading: Loading
});
const PlatformAdmin = dynamic(() => import('./admin/platform-admin').then(m => m.PlatformAdmin), {
  loading: Loading
});
const RecordModule = dynamic(() => import('./records/record-module').then(m => m.RecordModule), {
  loading: Loading
});
const MemberSettings = dynamic(() => import('./people/member-settings').then(m => m.MemberSettings), {
  loading: Loading
});
const DocumentLibrary = dynamic(() => import('./documents/document-library').then(m => m.DocumentLibrary), {
  loading: Loading
});
const MeetingModule = dynamic(() => import('./meetings/meeting-module').then(m => m.MeetingModule), {
  loading: Loading
});
const Profile = dynamic(() => import('./profile'), {
  loading: Loading
});
const AuditLog = dynamic(() => import('./audit/audit-log').then(m => m.AuditLog), {
  loading: Loading
});
const Kiosk = dynamic(() => import('./kiosk/kiosk').then(m => m.Kiosk), {
  loading: Loading
});
const Inbox = dynamic(() => import('./inbox/inbox').then(m => m.Inbox), {
  loading: Loading
});
const RequestList = dynamic(() => import('./requests/request-list').then(m => m.RequestList), {
  loading: Loading
});
const RequestDetail = dynamic(() => import('./requests/request-detail').then(m => m.RequestDetail), {
  loading: Loading
});
const PolicyAssistant = dynamic(() => import('./knowledge/policy-assistant').then(m => m.PolicyAssistant), {
  loading: Loading
});
export default function Workspace() {
  const router = useRouter(),
    path = usePathname();
  const [data, setData] = useState<Bootstrap | null>(null),
    [loaded, setLoaded] = useState(false),
    [authState, setAuthState] = useState<AuthState>({}),
    [error, setError] = useState(''),
    [toast, setToast] = useState(''),
    [profile, setProfile] = useState(false),
    [modal, setModal] = useState(''),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0),
    [search, setSearch] = useState(''),
    [navOpen, setNavOpen] = useState(false),
    [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('octifex-sidebar-collapsed') === 'true');
    } catch {}
  }, []);
  const toggleSidebar = () => setSidebarCollapsed(previous => {
    const next = !previous;
    try {
      localStorage.setItem('octifex-sidebar-collapsed', String(next));
    } catch {}
    return next;
  });
  const load = useCallback(async () => {
    try {
      const d = await api('bootstrap');
      setData(d);
      setError('');
    } catch (e) {
      if ((e as Error).message === 'Sign in to continue') {
        setData(null);
      } else setError((e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, []);
  useEffect(() => {
    load();
    api('auth/state').then(setAuthState).catch(() => {});
  }, [load]);
  useEffect(() => {
    if (!data) return;
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    let refreshed = Date.now();
    const poll = async () => {
      try {
        if (!document.hidden) {
          if (Date.now() - refreshed >= 60000) {
            await load();
            refreshed = Date.now();
          } else {
            const pulse = await api('pulse');
            if (active) setData(current => current ? {
              ...current,
              calls: pulse.calls
            } : current);
          }
        }
      } catch (e) {
        if ([401, 403].includes((e as Error & {
          status?: number;
        }).status ?? 0)) await load();
      }
      if (active) timer = setTimeout(poll, 4000);
    };
    timer = setTimeout(poll, 4000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [data?.user.id, load]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  const lastActivity = useRef(0);
  useEffect(() => {
    if (!data || data.tenant.approval_status && data.tenant.approval_status !== 'approved') return;
    const map: Record<string, string> = {
      '/': 'home',
      '/provider': 'dashboard',
      '/messages': 'messages',
      '/provider/inbox': 'messages',
      '/documents': 'documents',
      '/provider/knowledge': 'documents',
      '/profile': 'profile',
      '/admin': 'platform',
      '/assistant': 'documents',
      '/concern': 'requests',
      '/book': 'meetings'
    };
    const leaf = path.split('/').filter(Boolean).at(-1) || 'home';
    const allowed = ['requests', 'meetings', 'reports', 'clients', 'tasks', 'deliverables', 'billing', 'sites', 'analytics', 'automations', 'settings'];
    const module = map[path] || (path.startsWith('/requests/') ? 'requests' : allowed.includes(leaf) ? leaf : null);
    if (!module) return;
    const record = (event?: Event) => {
      if (event && !event.isTrusted || document.hidden || Date.now() - lastActivity.current < 60000) return;
      lastActivity.current = Date.now();
      api('activity', 'POST', {
        module
      }).catch(() => {});
    };
    record();
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    events.forEach(name => window.addEventListener(name, record, {
      passive: true
    }));
    return () => events.forEach(name => window.removeEventListener(name, record));
  }, [data?.user.id, data?.tenant.approval_status, path]);
  const go = (url: string) => {
    setProfile(false);
    setNavOpen(false);
    setError('');
    router.push(url);
  };
  const mutate: Mutation = async (endpoint, method, body, message = 'Saved') => {
    setBusy(true);
    setError('');
    try {
      const result = await api(endpoint, method, body);
      setToast(message);
      setRevision(r => r + 1);
      await load();
      return result;
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    setBusy(true);
    try {
      await api('auth/logout', 'POST', {});
      setData(null);
      setProfile(false);
      window.location.replace('/login');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const startCall = async (person: string, mode = 'video') => {
    const r = await mutate('calls', 'POST', {
      callee_id: person,
      mode
    }, 'Call room created');
    if (r) go('/call/' + r.id);
  };
  const demoPanel = authState.demoAccounts?.length && authState.demoPassword ? <details className="demo-accounts demo-workspace-accounts"><summary>Demo accounts &amp; credentials</summary><p>Use another browser profile to test two people at once.</p><div className="demo-password">Password for all sample accounts: <code>{authState.demoPassword}</code></div>{authState.demoAccounts.map(account => <div className="demo-account" key={account.email}><span><strong>{account.name}</strong><small>{account.email}</small></span><span>{account.role}</span></div>)}</details> : null;
  if (!loaded) return <Loading />;
  if (!data) return <Authentication state={authState} path={path} error={error} onError={setError} onSuccess={async () => {
    const fresh = await api('bootstrap');
    setData(fresh);
    go(fresh.user.is_platform_admin ? '/admin' : path.startsWith('/call/') ? path : ['consultant', 'delivery', 'specialist'].includes(fresh.user.role) ? '/provider' : fresh.user.role === 'kiosk' ? '/kiosk' : '/');
  }} />;
  if (path === '/invite') return <div className="login-page auth-page"><main className="login-form"><Brand /><h1>Open your invitation</h1><p>You are currently signed in as <strong>{data.user.email}</strong> in {data.tenant.name}.</p><p>Sign out to review this invitation and activate the invited account. Your invitation link will be kept.</p>{error && <div className="error" role="alert">{error}</div>}<div className="button-row"><button className="primary" disabled={busy} onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await api('auth/logout', 'POST', {});
            window.location.reload();
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}>Sign out &amp; continue</button><button className="secondary" disabled={busy} onClick={() => go(['delivery', 'consultant', 'specialist'].includes(data.user.role) ? '/provider' : '/')}>Keep current account</button></div></main></div>;
  if (path === '/admin') return <><PlatformAdmin data={data} go={go} logout={logout} /><div className="demo-fixed-panel">{demoPanel}</div></>;
  if (data.tenant.approval_status && data.tenant.approval_status !== 'approved') return <ApprovalWaiting data={data} error={error} refresh={load} logout={logout} />;
  const incoming = data.calls.find(call => call.callee_id === data.user.id && !call.accepted_at);
  const staff = ['delivery', 'consultant', 'specialist'].includes(data.user.role),
    provider = path.startsWith('/provider'),
    admin = data.user.role === 'delivery';
  const nav = [['Home', '/'], ['Requests', '/requests'], ['Messages', '/messages'], ['Meetings', '/meetings'], ['Documents', '/documents'], ['Reports', '/reports']];
  const pnav = [['Command centre', '/provider'], ['Inbox', '/provider/inbox'], ['Service requests', '/provider/requests'], ['Clients', '/provider/clients'], ['Meetings', '/provider/meetings'], ['Tasks', '/provider/tasks'], ['Deliverables', '/provider/deliverables'], ['Knowledge base', '/provider/knowledge'], ['Automations', '/provider/automations'], ['Billing', '/provider/billing'], ['Analytics', '/provider/analytics'], ...(data.user.is_platform_admin ? [['Platform administration', '/admin']] : []), ...(admin ? [['People & settings', '/provider/settings'], ['HR sites', '/provider/sites'], ['Audit log', '/provider/audit']] : [])];
  if (path.startsWith('/call/')) return <AvatarProvider people={[data.user, ...data.people.filter(p => p.id !== data.user.id)]}><CallScreen id={path.split('/')[2]} user={data.user} onLeave={() => go(staff ? '/provider' : '/')} notify={setToast} /></AvatarProvider>;
  if (path === '/kiosk') return <><Kiosk data={data} mutate={mutate} error={error} logout={logout} /><div className="demo-fixed-panel">{demoPanel}</div></>;
  let content;
  const props = {
    data,
    mutate,
    go,
    busy,
    revision,
    startCall
  };
  if (provider && !staff) content = <Panel title="Provider access required"><p>Your account does not have access to this workspace.</p></Panel>;else if (path === '/provider' || path === '/') content = <Dashboard {...props} provider={provider} newRequest={() => setModal('request')} />;else if (path.startsWith('/requests/')) content = <RequestDetail {...props} id={path.split('/')[2]} />;else if (path.endsWith('/requests')) content = <RequestList {...props} newRequest={() => setModal('request')} search={search} />;else if (path === '/messages' || path === '/provider/inbox') content = <Inbox {...props} />;else if (path === '/assistant') content = <PolicyAssistant {...props} newRequest={() => setModal('request')} />;else if (path === '/concern') content = <div className="narrow-main" style={{
    margin: 'auto'
  }}><Title title="Confidential support" subtitle="A person will handle this." /><Panel><div className="person"><span className="spark-tile"><Lock /></span><h3>Talk to employee relations privately</h3></div><p style={{
        margin: '20px 0'
      }}>Only you and the assigned specialist can access a sealed case. Your concern will not appear in other consultants’ queues.</p><button className="primary full" onClick={() => setModal('concern')}>Open a private case</button><p className="muted" style={{
        marginTop: 20
      }}>If you are in immediate danger, contact site security or local emergency services.</p></Panel></div>;else if (path.endsWith('/meetings') || path === '/book') content = <MeetingModule {...props} initiallyCreate={path === '/book'} />;else if (path === '/documents' || path === '/provider/knowledge') content = <DocumentLibrary {...props} knowledge={path.endsWith('knowledge')} />;else if (path === '/profile') content = <Profile {...props} logout={logout} />;else if (path === '/provider/settings') content = <MemberSettings {...props} />;else if (path === '/provider/audit') content = <AuditLog revision={revision} />;else if (path === '/reports' || path === '/provider/analytics') content = <Dashboard {...props} provider={staff} analytics newRequest={() => setModal('request')} />;else if (provider && modules[path.split('/')[2]]) content = <RecordModule {...props} kind={path.split('/')[2]} />;else content = <Panel title="Page not found"><button className="primary" onClick={() => go(staff ? '/provider' : '/')}>Open workspace</button></Panel>;
  return <AvatarProvider people={[data.user, ...data.people.filter(p => p.id !== data.user.id)]}><div className={'app ' + (provider && staff ? 'provider-app' + (sidebarCollapsed ? ' sidebar-collapsed' : '') : path === '/' ? 'home-app' : '') + (path === '/provider/inbox' || path === '/messages' ? ' inbox-app' : '')}>{provider && staff && <>{navOpen && <button className="nav-shade" aria-label="Close navigation" onClick={() => setNavOpen(false)} />}<aside className={"sidebar " + (navOpen ? "is-open" : "")}><div className="sidebar-heading"><Brand provider /><button className="sidebar-toggle" onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button></div><nav>{pnav.map(([label, url]) => <button key={url} title={label} aria-label={label} className={path === url ? 'active' : ''} onClick={() => {
              setSearch('');
              go(url);
            }}><NavIcon label={label} /><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><button className="profile-trigger" onClick={() => go('/profile')}><Avatar name={data.user.name} person={data.user} /><span className="profile-trigger-meta"><span className="profile-trigger-name">{data.user.name}</span><span className="profile-trigger-role">{data.user.job_title || data.user.role}</span></span></button><small>{data.tenant.name}</small><button onClick={() => go('/')}>Employee workspace</button></div></aside></>}<header className="topbar">{provider && staff && <button className="mobile-menu-btn" aria-label="Open navigation" onClick={() => setNavOpen(!navOpen)}><Menu size={20} /></button>}{provider && staff ? <form className="provider-search" onSubmit={e => {
          e.preventDefault();
          go('/provider/requests');
        }}><Search size={18} /><input aria-label="Search service requests" placeholder="Search service requests by subject or number" value={search} onChange={e => setSearch(e.target.value)} /></form> : <><Brand /><nav className="topnav">{nav.map(([label, url]) => <button key={url} className={path === url ? 'active' : ''} onClick={() => go(url)}>{label}</button>)}</nav><span className="company">{data.tenant.name}</span></>}{provider && staff && <button className="primary" onClick={() => setModal('request')}><Plus size={13} />New request</button>}<button className="btn-top" aria-label="Call invitations" onClick={() => setModal('notifications')}><Phone size={13} /><span>Call invitations</span>{data.calls.length > 0 && <i className="notification-dot" />}</button><div className="profile-wrap"><button className="btn-top" aria-label="Account menu" onClick={() => setProfile(!profile)}><UserRound size={13} /><span>Account menu</span></button>{profile && <div className="profile-menu"><strong>{data.user.name}</strong><small>{data.user.email}</small><button onClick={() => go('/profile')}>Your profile</button>{data.user.is_platform_admin && <button onClick={() => go('/admin')}>Platform administration</button>}{staff && <button onClick={() => go(provider ? '/' : '/provider')}>{provider ? 'Employee workspace' : 'Command centre'}</button>}<button onClick={() => go('/kiosk')}>HR desk</button><button disabled={busy} onClick={logout}><LogOut size={16} /> Sign out</button></div>}</div></header><main className="main">{demoPanel}{incoming && <div className="incoming-call" role="status"><div className="incoming-call-icon">{incoming.mode === 'audio' ? <Phone size={22} /> : <Video size={22} />}</div><div><strong>{incoming.caller_name} is calling</strong><p>Incoming {incoming.mode === 'audio' ? 'voice' : 'video'} call</p></div><div className="button-row"><button className="secondary" disabled={busy} onClick={() => mutate('calls/' + incoming.id + '/decline', 'POST', {}, 'Call declined')}>Decline</button><button className="primary" disabled={busy} onClick={async () => {
              if (await mutate('calls/' + incoming.id + '/accept', 'POST', {}, 'Call accepted')) go('/call/' + incoming.id);
            }}>Accept call</button></div></div>}{error && <div className="error" role="alert">{error}<button className="link" onClick={() => setError('')}>Dismiss</button></div>}{content}</main><nav className="bottomnav">{[['Home', staff ? '/provider' : '/', Home], ['Requests', '/requests', FileText], ['Chat', '/messages', MessageSquare], ['Documents', '/documents', FileText], ['Profile', '/profile', UserRound]].map(([label, url, Icon]: any) => <button key={url} className={path === url ? 'active' : ''} onClick={() => go(url)}><Icon size={21} />{label}</button>)}</nav>{toast && <div className="toast is-visible" role="status"><Check size={18} />{toast}</div>}{modal && <Modal title={modal === 'notifications' ? 'Call invitations' : modal === 'concern' ? 'Open a private case' : 'New service request'} onClose={() => {
        setModal('');
        setError('');
      }}>{error && <div className="error">{error}</div>}{modal === 'notifications' ? <>{data.calls.length ? data.calls.map(call => <button className="list-row" key={call.id} onClick={async () => {
            if (call.callee_id === data.user.id && !call.accepted_at && !(await mutate('calls/' + call.id + '/accept', 'POST', {}, 'Call accepted'))) return;
            setModal('');
            go('/call/' + call.id);
          }}><div><strong>{call.caller_id === data.user.id ? call.callee_name : call.caller_name}</strong><small>{call.mode} call · {date(call.created_at)}</small></div><Badge>{!call.accepted_at && call.callee_id === data.user.id ? 'Incoming call' : 'Open room'}</Badge></button>) : <p>No pending calls.</p>}</> : <form className="form" onSubmit={async e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const result = await mutate('requests', 'POST', {
            title: f.get('title'),
            body: f.get('body'),
            category: modal === 'concern' ? 'Private concern' : f.get('category'),
            priority: f.get('priority'),
            employee_id: f.get('employee_id') || null,
            client_id: f.get('client_id') || null,
            owner_id: null
          }, 'Request created');
          if (result) {
            setModal('');
            go('/requests/' + result.id);
          }
        }}>{modal === 'concern' && <p className="answer">Your case will be assigned to an employee relations specialist. If no specialist has been configured, it stays sealed and unassigned until one is available.</p>}<label>Subject<input name="title" required maxLength={200} /></label>{modal !== 'concern' && <label>Category<select name="category">{categories.filter(c => c !== 'Private concern').map(c => <option key={c}>{c}</option>)}</select></label>}<label>Priority<select name="priority" defaultValue="Normal">{['Low', 'Normal', 'High', 'Urgent'].map(p => <option key={p}>{p}</option>)}</select></label>{staff && <><label>Raised for<select name="employee_id" defaultValue={data.user.id}>{data.people.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Client<select name="client_id"><option value="">No client</option>{data.clients.map(c => <option value={c.id} key={c.id}>{c.title}</option>)}</select></label></>}<label>Details<textarea name="body" required maxLength={10000} rows={5} /></label><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Create request'}</button></form>}</Modal>}</div></AvatarProvider>;
}
