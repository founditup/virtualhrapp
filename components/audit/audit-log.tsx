'use client';

import { useState, useEffect } from 'react';
import { Entity } from '@/lib/types';
import { Panel, api, date } from '@/components/ui';
import { Title } from '@/components/layout/page-title';
export function AuditLog({
  revision
}: {
  revision: number;
}) {
  const [rows, setRows] = useState<Entity[]>([]),
    [error, setError] = useState('');
  useEffect(() => {
    api('audit').then(setRows).catch(e => setError(e.message));
  }, [revision]);
  return <><Title title="Audit log" subtitle="Recent administrative and service events. Restricted cases stay restricted." />{error && <div className="error">{error}</div>}<Panel>{rows.map(r => <div key={r.id} className="list-row"><div><strong>{r.action}</strong><small>{r.name} · {date(r.created_at)}</small></div><small>{r.entity_id.slice(0, 8)}</small></div>)}{!rows.length && <p>No events yet.</p>}</Panel></>;
}
