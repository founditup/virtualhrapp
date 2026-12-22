'use client';

import { useState } from 'react';
import { Clock3, XCircle, RefreshCw } from 'lucide-react';
import { Bootstrap } from '@/lib/types';
import { Badge } from '@/components/ui';
import { Brand } from '@/components/brand/brand';
export function ApprovalWaiting({
  data,
  error,
  refresh,
  logout
}: {
  data: Bootstrap;
  error: string;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    rejected = data.tenant.approval_status === 'rejected';
  return <div className="approval-page"><div className="approval-card"><Brand /><span className="approval-icon">{rejected ? <XCircle size={30} /> : <Clock3 size={30} />}</span><h1>{rejected ? 'Company access was not approved' : 'Your company is awaiting approval'}</h1><p><strong>{data.tenant.name}</strong> has been registered. {rejected ? 'Review the decision below.' : 'A platform administrator will review your company before workspace access is enabled.'}</p><div className="approval-details"><span>Account</span><strong>{data.user.email}</strong><span>Status</span><Badge>{rejected ? 'Rejected' : 'Pending approval'}</Badge>{data.tenant.approval_reason && <><span>Review note</span><p>{data.tenant.approval_reason}</p></>}</div>{error && <div className="error" role="alert">{error}</div>}<div className="button-row"><button disabled={busy} className="primary" onClick={async () => {
          setBusy(true);
          try {
            await refresh();
          } finally {
            setBusy(false);
          }
        }}><RefreshCw size={16} />{busy ? 'Checking…' : 'Refresh status'}</button><button className="secondary" disabled={busy} onClick={logout}>Sign out</button></div></div></div>;
}
