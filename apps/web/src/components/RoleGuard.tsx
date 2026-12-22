'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { useAuth, type SessionUser } from './Providers';
import { LoadingState } from './UiStates';

const HOME_BY_ROLE: Record<SessionUser['role'], string> = {
  OWNER: '/dashboard/owner',
  BROKER: '/dashboard/broker',
  PROSPECTIVE_TENANT: '/dashboard/tenant',
  ACTIVE_TENANT: '/dashboard/tenant',
  FACILITY_MANAGER: '/dashboard/facility',
  ADMIN: '/dashboard/admin',
};

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: Array<SessionUser['role']>;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingState label="Verifying permissions..." />;

  if (!user) {
    return (
      <div className="card max-w-lg mx-auto text-center py-10 space-y-3">
        <ShieldAlert className="h-10 w-10 text-teal-600 mx-auto" />
        <h2 className="text-lg font-bold text-navy-800">Sign In Required</h2>
        <p className="text-sm text-slate-600">Please sign in to access this workspace.</p>
        <Link href="/login" className="btn-primary inline-flex">Go to Sign In</Link>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="card max-w-lg mx-auto text-center py-10 space-y-3">
        <ShieldAlert className="h-10 w-10 text-red-600 mx-auto" />
        <h2 className="text-lg font-bold text-navy-800">Access Restricted</h2>
        <p className="text-sm text-slate-600">
          Your role (<strong>{user.role}</strong>) does not have permission to view this page.
        </p>
        <Link href={HOME_BY_ROLE[user.role] ?? '/'} className="btn-navy inline-flex">
          Return to My Dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
