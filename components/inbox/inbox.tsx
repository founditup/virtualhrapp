'use client';

import { useSearchParams } from 'next/navigation';
import { Fragment, useState, useEffect, useCallback, useRef } from 'react';
import { Archive, Send, Check, MessageSquare, Plus, Video, Phone, ChevronLeft, Search } from 'lucide-react';
import { Entity, Person } from '@/lib/types';
import { Modal, Avatar, api, date } from '@/components/ui';
import { Props } from '@/components/shared/module-types';
export function Inbox({
  data,
  mutate,
  busy,
  startCall
}: Props) {
  const searchParams = useSearchParams();
  const [threads, setThreads] = useState<Entity[]>([]),
    [current, setCurrent] = useState<string | null>(null),
    [detail, setDetail] = useState<any>(null),
    [messages, setMessages] = useState<Entity[]>([]),
    [draft, setDraft] = useState(''),
    [open, setOpen] = useState(false),
    [error, setError] = useState(''),
    [search, setSearch] = useState(''),
    [archived, setArchived] = useState(false),
    [sending, setSending] = useState(false),
    [hasOlder, setHasOlder] = useState(false);
  const cursor = useRef(0),
    lastRead = useRef(0),
    scroll = useRef<HTMLDivElement>(null),
    nonce = useRef<{
      body: string;
      nonce: string;
    } | null>(null);
  useEffect(() => {
    const selected = searchParams.get('conversation');
    if (selected && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selected)) setCurrent(selected);
  }, [searchParams]);
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(search), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const loadThreads = useCallback(async () => {
    try {
      setThreads(await api('conversations?q=' + encodeURIComponent(searchQuery) + '&archived=' + archived));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [searchQuery, archived]);
  useEffect(() => {
    loadThreads();
    const t = setInterval(() => {
      if (!document.hidden) loadThreads();
    }, 5000);
    return () => clearInterval(t);
  }, [loadThreads]);
  useEffect(() => {
    if (!current) return;
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    cursor.current = 0;
    lastRead.current = 0;
    setMessages([]);
    setDetail(null);
    setHasOlder(false);
    setError('');
    const load = async () => {
      try {
        const r = await api('conversations/' + current + '?after=' + cursor.current);
        if (!active) return;
        setDetail(r);
        if (!cursor.current) setHasOlder(r.hasMore);
        if (r.messages.length) {
          const nearBottom = !scroll.current || scroll.current.scrollHeight - scroll.current.scrollTop - scroll.current.clientHeight < 90;
          setMessages(previous => {
            const unique = new Map([...previous, ...r.messages].map((m: Entity) => [m.id, m]));
            return [...unique.values()].sort((a, b) => Number(a.id) - Number(b.id));
          });
          cursor.current = Number(r.messages.at(-1).id);
          if (nearBottom) requestAnimationFrame(() => {
            if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
          });
        }
        if (!document.hidden && cursor.current > lastRead.current) {
          await api('conversations/' + current, 'PATCH', {
            read: true
          });
          lastRead.current = cursor.current;
          loadThreads();
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      }
      if (active) timer = setTimeout(load, 2000);
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [current, loadThreads]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !current || sending) return;
    if (nonce.current?.body !== body) nonce.current = {
      body,
      nonce: crypto.randomUUID()
    };
    setSending(true);
    setError('');
    try {
      const result = await api('conversations/' + current + '/messages', 'POST', nonce.current);
      setMessages(m => [...m.filter(x => x.id !== result.id), {
        ...result,
        sender_name: data.user.name
      }]);
      setDraft('');
      nonce.current = null;
      await loadThreads();
      requestAnimationFrame(() => {
        if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  const other = detail?.members?.find((m: Person) => m.id !== data.user.id);
  const role = (p?: Person) => p?.role === 'employee' ? 'Employee' : p?.role === 'specialist' ? 'Specialist' : p?.role === 'delivery' ? 'HR Manager' : 'HR Consultant';
  const member = (p: Person) => ({
    ...data.people.find(x => x.id === p.id),
    ...p
  });
  const archive = async (cid: string) => {
    try {
      await api('conversations/' + cid, 'PATCH', {
        archived: !archived
      });
      if (current === cid) setCurrent(null);
      loadThreads();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return <><div className={'inbox-workspace ' + (current ? 'is-thread-open' : '')}><section className="inbox-list-col" aria-label="Conversations"><div className="inbox-header"><div className="inbox-title-row"><h1 className="inbox-title">Inbox</h1></div><p className="inbox-subtitle">Private conversations with real members of your workspace.</p><div className="inbox-search"><Search /><input aria-label="Search conversations" placeholder="Search conversations" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="inbox-controls"><button className={'btn-chip ' + (archived ? 'is-active' : '')} aria-pressed={archived} onClick={() => {
              setArchived(!archived);
              setCurrent(null);
            }}><Archive />Archived</button><button className="btn-new-conv" onClick={() => setOpen(true)}><Plus />New conversation</button></div></div><div className="conversation-list">{threads.map(t => {
            const peer = member(t.members?.find((p: Person) => p.id !== data.user.id) ?? data.user);
            return <div className={'conv-row ' + (current === t.id ? 'is-selected' : '')} key={t.id}><button className="conv-select" aria-label={'Open conversation: ' + t.title} onClick={() => setCurrent(t.id)}><span className="avatar-wrap"><Avatar name={peer.name} person={peer} />{peer.online && <span className="online-dot" />}</span><span className="conv-body"><span className="conv-top"><span className="conv-name">{t.members?.length > 2 ? t.title : peer.name}</span><span className={'role-tag ' + (peer.role === 'employee' ? 'is-member' : 'is-provider')}>{t.members?.length > 2 ? 'Group' : role(peer)}</span></span><span className="conv-subject">{t.title}</span><span className="conv-meta-row"><span className="conv-preview">{t.preview || 'No messages yet'}</span><span className="conv-time">{date(t.updated_at)}</span></span></span></button>{t.unread > 0 && <span className="unread-dot" aria-label={t.unread + ' unread messages'} />}<button className="conv-archive-btn" aria-label={(archived ? 'Restore: ' : 'Archive: ') + t.title} onClick={() => archive(t.id)}><Archive /></button></div>;
          })}{!threads.length && <div className="empty"><MessageSquare size={30} /><p>No conversations yet.</p><button className="link" onClick={() => setOpen(true)}>Start a conversation</button></div>}</div></section><section className="thread-col" aria-label="Active conversation">{current ? <><div className="thread-header"><div className="thread-peer"><button className="mobile-back-btn" aria-label="Back to conversations" onClick={() => setCurrent(null)}><ChevronLeft size={16} /></button>{other && <span className="avatar-wrap"><Avatar name={other.name} person={member(other)} />{other.online && <span className="online-dot" />}</span>}<div className="thread-peer-info"><div className="thread-peer-top"><span className="thread-peer-name">{detail?.members?.length > 2 ? detail.conversation.title : other?.name ?? 'Loading conversation…'}</span>{other && <span className={'role-tag ' + (member(other).role === 'employee' ? 'is-member' : 'is-provider')}>{role(member(other))}</span>}</div><div className="thread-peer-sub"><span>{detail?.conversation.title}</span>{other?.online && <><span>·</span><span>Active now</span></>}</div></div></div><div className="thread-actions"><button className="btn-action is-archive" aria-label={archived ? 'Restore conversation' : 'Archive conversation'} onClick={() => archive(current)}><Archive /><span>{archived ? 'Restore' : 'Archive'}</span></button>{other && detail?.members.length === 2 && <><button className="btn-action" aria-label="Start audio call" onClick={() => startCall(other.id, 'audio')}><Phone /><span>Start audio call</span></button><button className="btn-action" aria-label="Start video call" onClick={() => startCall(other.id)}><Video /><span>Start video call</span></button></>}</div></div><div className="message-stream" ref={scroll}>{hasOlder && <button className="btn-chip" onClick={async () => {
              try {
                const r = await api('conversations/' + current + '?before=' + messages[0].id);
                setMessages(m => [...r.messages, ...m]);
                setHasOlder(r.hasMore);
              } catch (e) {
                setError((e as Error).message);
              }
            }}>Load earlier messages</button>}{messages.map((m, index) => {
              const sent = m.sender_id === data.user.id;
              const day = new Date(m.created_at).toLocaleDateString(undefined, {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });
              const prev = index ? new Date(messages[index - 1].created_at).toLocaleDateString(undefined, {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              }) : null;
              return <Fragment key={m.id}>{day !== prev && <div className="date-divider">{day}</div>}<div className={'msg-group ' + (sent ? 'is-sent' : 'is-received')}>{!sent && <Avatar name={m.sender_name} person={{
                    ...member({
                      id: m.sender_id,
                      name: m.sender_name,
                      role: ''
                    }),
                    has_avatar: m.has_avatar,
                    avatar_version: m.avatar_version
                  }} />}<div className="msg-content"><div className="msg-bubble">{m.body}</div><div className="msg-meta"><span>{date(m.created_at)}</span>{sent && other && +new Date(other.read_at) >= +new Date(m.created_at) && <span className="read-receipt"><Check size={12} />Seen</span>}</div></div></div></Fragment>;
            })}{!messages.length && <p className="muted">Start the conversation. Only its participants can see these messages.</p>}</div><div className="composer-wrap">{error && <div className="error" role="alert">{error}</div>}<form className="composer" onSubmit={send}><span className="composer-icon"><MessageSquare /></span><textarea aria-label="Write a message" placeholder="Write a message" value={draft} onChange={e => setDraft(e.target.value)} rows={1} maxLength={10000} required onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }} /><button className="btn-send" aria-label="Send message" disabled={sending || !draft.trim()}><Send size={13} /><span>{sending ? 'Sending…' : 'Send message'}</span></button></form></div></> : <div className="empty inbox-placeholder"><MessageSquare size={42} /><h2>Your conversations</h2><p>Select a conversation or start a new one.</p>{error && <div className="error">{error}</div>}</div>}</section></div>{open && <Modal title="New conversation" onClose={() => setOpen(false)}><form className="form" onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const result = await mutate('conversations', 'POST', {
          title: f.get('title'),
          participants: f.getAll('participants')
        }, 'Conversation created');
        if (result) {
          setOpen(false);
          await loadThreads();
          setCurrent(result.id);
        }
      }}><label>Subject<input name="title" required maxLength={200} /></label><fieldset className="participant-list"><legend>Participants</legend>{data.people.filter(p => p.id !== data.user.id && p.role !== 'kiosk').map(p => <label key={p.id}><input type="checkbox" name="participants" value={p.id} /><Avatar name={p.name} person={p} />{p.name}<small>{p.role}</small></label>)}</fieldset><button className="primary" disabled={busy}>Create conversation</button></form></Modal>}</>;
}
