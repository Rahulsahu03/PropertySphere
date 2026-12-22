'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState } from '@/components/UiStates';
import { useToast } from '@/components/Providers';
import { apiFetch } from '@/lib/api';

interface DocItem {
  id: string;
  fileName: string;
  documentType: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export default function DocumentsPage() {
  const { notify } = useToast();
  const qc = useQueryClient();
  const [fileName, setFileName] = useState('');
  const [docType, setDocType] = useState('ID_PROOF');

  const { data: docs, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: () => apiFetch<DocItem[]>('/documents'),
  });

  const handleUploadMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/documents', {
        method: 'POST',
        body: JSON.stringify({
          documentType: docType,
          fileName,
          mimeType: 'application/pdf',
          sizeBytes: 102400,
        }),
      });
      setFileName('');
      await qc.invalidateQueries({ queryKey: ['documents'] });
      notify('Document registered in private storage!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSignedUrl = async (id: string) => {
    try {
      const res = await apiFetch<{ url: string; expiresAt: string }>(`/documents/${id}/signed-url`);
      notify(`Short-lived signed URL issued (expires ${new Date(res.expiresAt).toLocaleTimeString()})`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Access denied', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading private documents..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Private Document Vault</h1>
        <p className="text-sm text-slate-600">Protected by RBAC ownership checks and short-lived HMAC signed URLs.</p>
      </div>

      <form onSubmit={handleUploadMeta} className="card flex flex-wrap gap-3 items-center">
        <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field w-48">
          <option value="ID_PROOF">ID Proof</option>
          <option value="INCOME_PROOF">Income Proof</option>
          <option value="LEASE_CONTRACT">Lease Contract</option>
          <option value="INSPECTION_REPORT">Inspection Report</option>
        </select>
        <input required value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="document.pdf" className="input-field flex-1" />
        <button type="submit" className="btn-primary">Register Document</button>
      </form>

      <div className="card space-y-3">
        {(docs ?? []).map((d) => (
          <div key={d.id} className="flex flex-wrap justify-between items-center border-b border-slate-100 pb-2 text-sm">
            <div>
              <div className="font-semibold text-navy-800">{d.fileName}</div>
              <div className="text-xs text-slate-500">{d.documentType} • {Math.round(d.sizeBytes / 1024)} KB</div>
            </div>
            <button onClick={() => handleSignedUrl(d.id)} className="btn-outline text-xs py-1">
              Get Signed URL
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
