'use client';

import { useEffect, useState } from 'react';
import { Panel, Loading, api } from '@/components/ui';
import { UsageMetrics } from '@/components/admin/usage-metrics';
import { UsageUsers } from '@/components/admin/usage-users';
import { Title } from '@/components/layout/page-title';
import { Metrics, UsageUser } from '@/components/admin/types';
export function TenantUsage({
  revision
}: {
  revision: number;
}) {
  const [usage, setUsage] = useState<{
      metrics: Metrics;
      modules: {
        module: string;
        events: number;
        active_users: number;
      }[];
      users: UsageUser[];
    } | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    api('usage').then(r => {
      if (alive) {
        setUsage(r);
        setError('');
      }
    }).catch(e => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [revision]);
  return <section className="tenant-usage"><Title title="Company usage" subtitle="Activity from people in your company workspace." />{error && <div className="error">{error}</div>}{usage ? <><UsageMetrics metrics={usage.metrics} /><Panel title="Usage by person"><p className="usage-note">Counts include recorded module interactions and completed business actions. Background polling is excluded.</p><UsageUsers users={usage.users} /></Panel><Panel title="Module activity · 30 days" className="settings-panel">{usage.modules.length ? <div className="table-scroll"><table><thead><tr><th>Module</th><th>Recorded interactions</th><th>Active users</th></tr></thead><tbody>{usage.modules.map(m => <tr key={m.module}><td>{m.module}</td><td>{m.events}</td><td>{m.active_users}</td></tr>)}</tbody></table></div> : <p>No recorded activity yet.</p>}</Panel></> : !error && <Loading />}</section>;
}
