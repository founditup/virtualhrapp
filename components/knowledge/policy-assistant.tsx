'use client';

import { useState, useEffect } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { api } from '@/components/ui';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
export function PolicyAssistant({
  go,
  newRequest
}: Props & {
  newRequest: () => void;
}) {
  const [question, setQuestion] = useState(''),
    [messages, setMessages] = useState<any[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    setQuestion(new URLSearchParams(window.location.search).get('q') ?? '');
    api('assistant').then(rows => setMessages(rows.reverse().flatMap((r: any) => [{
      role: 'user',
      body: r.question
    }, {
      role: 'assistant',
      body: r.answer,
      source: r.source
    }]))).catch(e => setError(e.message));
  }, []);
  return <div className="policy-chat"><Title title="Approved policy search" subtitle="Answers are excerpts from policies published for your organization." /><div className="chat-shell"><div className="chat-scroll">{!messages.length && <div className="chat-welcome"><span className="spark-tile"><Sparkles /></span><h2>What would you like to know?</h2><p>Ask about policies, leave or benefits.</p></div>}{messages.map((m, i) => <div className={'chat-message ' + (m.role === 'user' ? 'user' : '')} key={i}><div className={'bubble ' + (m.role === 'user' ? 'user-bubble' : 'assistant-bubble')}>{m.body}{m.source && <small className="source">Source: {m.source}</small>}{m.role === 'assistant' && <div className="button-row"><button className="secondary small" onClick={newRequest}>Open a request</button><button className="secondary small" onClick={() => go('/messages')}>Message HR</button></div>}</div></div>)}{error && <div className="error">{error}</div>}</div><form className="chat-input" onSubmit={async e => {
        e.preventDefault();
        if (busy) return;
        const q = question.trim();
        if (!q) return;
        setBusy(true);
        setMessages(m => [...m, {
          role: 'user',
          body: q
        }]);
        setQuestion('');
        try {
          const r = await api('assistant', 'POST', {
            question: q
          });
          setMessages(m => [...m, {
            role: 'assistant',
            body: r.answer,
            source: r.source
          }]);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}><input aria-label="Policy question" placeholder="Ask about an approved policy" value={question} onChange={e => setQuestion(e.target.value)} required /><button className="primary" disabled={busy} aria-label="Search policies"><ArrowRight /></button></form></div></div>;
}
