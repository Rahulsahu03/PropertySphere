'use client';

import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-teal-600 mb-2" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="card text-center py-12">
      <Inbox className="h-10 w-10 text-slate-400 mx-auto mb-3" />
      <h3 className="text-base font-semibold text-navy-800">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-red-800">
      <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
      <div>
        <div className="text-sm font-semibold">Something went wrong</div>
        <div className="text-sm mt-0.5">{message}</div>
      </div>
    </div>
  );
}

export function KpiCard({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) {
  return (
    <div className="card">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</div>
      <div className="mt-2 text-2xl font-bold text-navy-800">{value}</div>
      {subtitle && <div className="mt-1 text-xs text-teal-700">{subtitle}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'ACTIVE' || status === 'APPROVED' || status === 'PAID' || status === 'SUCCEEDED' || status === 'PUBLISHED' || status === 'RESOLVED'
      ? 'bg-teal-100 text-teal-800'
      : status === 'OVERDUE' || status === 'REJECTED' || status === 'FAILED' || status === 'TERMINATED' || status === 'URGENT'
        ? 'bg-red-100 text-red-800'
        : 'bg-slate-100 text-slate-700';

  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>{status}</span>;
}

export function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
      <div className="card max-w-md w-full">
        <h3 className="text-lg font-bold text-navy-800">{title}</h3>
        <p className="text-sm text-slate-600 mt-2">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-outline">Cancel</button>
          <button onClick={onConfirm} className="btn-primary">Confirm</button>
        </div>
      </div>
    </div>
  );
}
