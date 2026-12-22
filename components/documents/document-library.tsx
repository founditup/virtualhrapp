'use client';

import { useState } from 'react';
import { Plus, Download, FileText } from 'lucide-react';
import { Entity } from '@/lib/types';
import { Panel, Modal, date } from '@/components/ui';
import { Title } from '@/components/layout/page-title';
import { Props } from '@/components/shared/module-types';
export function DocumentLibrary({
  data,
  mutate,
  busy,
  knowledge
}: Props & {
  knowledge: boolean;
}) {
  const [open, setOpen] = useState(false),
    [view, setView] = useState<Entity | null>(null),
    [reading, setReading] = useState(false),
    [localError, setLocalError] = useState(''),
    [q, setQ] = useState('');
  const staff = ['delivery', 'consultant', 'specialist'].includes(data.user.role);
  const docs = data.documents.filter(d => (!knowledge || d.approved) && d.title.toLowerCase().includes(q.toLowerCase()));
  return <><Title title={knowledge ? 'Knowledge base' : 'Documents'} subtitle={knowledge ? 'Publish approved policy text with a version and source.' : 'Secure documents and recorded policy acknowledgements.'} action={<button className="primary" onClick={() => setOpen(true)}><Plus size={17} />{knowledge ? 'Publish policy' : 'Upload document'}</button>} /><div className="filter-row"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search documents" aria-label="Search documents" /></div><Panel>{docs.length ? docs.map(d => <div className="list-row" key={d.id}><div><strong>{d.title}</strong><small>{d.category} · v{d.revision}{d.signed_at ? ' · Acknowledged ' + date(d.signed_at) : ''}</small></div><div className="button-row"><button className="secondary small" onClick={() => setView(d)}>Review</button><a className="link" href={'/api/documents/' + d.id}><Download size={17} />Download</a></div></div>) : <div className="empty"><FileText size={32} /><h3>No documents yet</h3><p>{knowledge ? 'Publish your organization’s approved policies.' : 'Upload a document or wait for HR to share one with you.'}</p></div>}</Panel>{view && <Modal title={view.title} onClose={() => setView(null)}><p className="muted">{view.category} · Version {view.revision}</p><div className="document-body">{view.body || 'Download this document to review its contents.'}</div><div className="button-row"><a className="secondary" href={'/api/documents/' + view.id}><Download size={16} />Download</a>{view.approved && !view.signed_at && <button className="primary" disabled={busy} onClick={async () => {
          if (await mutate('documents/' + view.id + '/sign', 'POST', {}, 'Acknowledgement recorded')) setView(null);
        }}>I have read and acknowledge</button>}{staff && <button className="link" disabled={busy} onClick={async () => {
          if (await mutate('documents/' + view.id, 'PATCH', {
            version: view.version,
            archived: true
          }, 'Document archived')) setView(null);
        }}>Archive</button>}</div><small className="muted">Acknowledgement records your identity and timestamp.</small></Modal>}{open && <Modal title={knowledge ? 'Publish policy' : 'Upload document'} onClose={() => setOpen(false)}>{localError && <div className="error">{localError}</div>}<form className="form" onSubmit={async e => {
        e.preventDefault();
        setLocalError('');
        setReading(true);
        try {
          const f = new FormData(e.currentTarget),
            file = f.get('file') as File;
          let upload;
          if (file?.size) {
            if (file.size > 10485760) throw Error('Maximum file size is 10 MB');
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result).split(',')[1]);
              reader.onerror = () => reject(Error('Could not read file'));
              reader.readAsDataURL(file);
            });
            upload = {
              name: file.name,
              mime: file.type || 'text/plain',
              base64
            };
          }
          const result = await mutate('documents', 'POST', {
            title: f.get('title'),
            category: f.get('category'),
            revision: f.get('revision'),
            body: f.get('body'),
            approved: knowledge,
            employee_id: staff ? f.get('employee_id') || null : data.user.id,
            client_id: f.get('client_id') || null,
            request_id: null,
            ...(upload ? {
              file: upload
            } : {})
          }, knowledge ? 'Policy published' : 'Document uploaded');
          if (result) setOpen(false);
        } catch (e) {
          setLocalError((e as Error).message);
        } finally {
          setReading(false);
        }
      }}><label>Title<input name="title" required maxLength={200} /></label><div className="two-col"><label>Category<input name="category" required defaultValue={knowledge ? 'Policies' : ''} /></label><label>Version<input name="revision" required defaultValue="1.0" /></label></div>{staff && <><label>Employee visibility<select name="employee_id"><option value="">All authorized employees</option>{data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Client visibility<select name="client_id"><option value="">Entire workspace</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label></>}<label>{knowledge ? 'Approved policy text' : 'Document text (optional with a file)'}<textarea name="body" rows={6} required={knowledge} maxLength={50000} /></label><label>File (maximum 10 MB)<input type="file" name="file" accept=".pdf,.txt,.csv,.png,.jpg,.jpeg,.docx" /></label>{knowledge && <label className="checkbox"><input type="checkbox" required />I confirm this policy is approved for its intended audience.</label>}<button className="primary" disabled={busy || reading}>{reading ? 'Uploading…' : knowledge ? 'Publish policy' : 'Save document'}</button></form></Modal>}</>;
}
