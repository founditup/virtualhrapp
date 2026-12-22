'use client';

import { useState, useEffect } from 'react';
import { Entity, Mutation } from '@/lib/types';
import { Panel, Badge, api } from '@/components/ui';
export function QueueManager({
  mutate,
  revision
}: {
  mutate: Mutation;
  revision: number;
}) {
  const [rows, setRows] = useState<Entity[]>([]);
  useEffect(() => {
    api('queue').then(setRows).catch(() => {});
  }, [revision]);
  return <Panel title="HR desk queue" className="settings-panel">{rows.length ? rows.map(r => <div className="list-row" key={r.id}><strong>A-{r.id}</strong><Badge>{r.status}</Badge><button className="secondary small" onClick={() => mutate('queue/' + r.id, 'PATCH', {
        status: r.status === 'Waiting' ? 'Serving' : 'Done'
      }, 'Queue updated')}>{r.status === 'Waiting' ? 'Call next' : 'Complete'}</button></div>) : <p>No one is waiting.</p>}</Panel>;
}
