'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Modal } from '@/components/ui';
export function AccessLink({
  link,
  onClose
}: {
  link: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false),
    [error, setError] = useState('');
  return <Modal title="Share this one-time access link" onClose={onClose}><p>The recipient sets their own password to activate their account. Share this link privately.</p><textarea className="invitation-link" aria-label="Invitation link" readOnly rows={4} value={link} />{error && <p role="alert">{error}</p>}<button className="primary" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true)).catch(() => setError('Select and copy the link manually.'))}><Copy size={16} />{copied ? 'Copied' : 'Copy link'}</button></Modal>;
}
