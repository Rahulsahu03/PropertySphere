'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@propertysphere/shared';
import type { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { useAuth, useToast, type SessionUser } from '@/components/Providers';

type LoginForm = z.infer<typeof loginSchema>;

const ROLE_REDIRECT: Record<string, string> = {
  OWNER: '/dashboard/owner',
  BROKER: '/dashboard/broker',
  PROSPECTIVE_TENANT: '/dashboard/tenant',
  ACTIVE_TENANT: '/dashboard/tenant',
  FACILITY_MANAGER: '/dashboard/facility',
  ADMIN: '/dashboard/admin',
};

const DEMO_ACCOUNTS = [
  { label: 'Owner', email: 'owner@propertysphere.local' },
  { label: 'Broker', email: 'broker@propertysphere.local' },
  { label: 'Prospect', email: 'prospect@propertysphere.local' },
  { label: 'Tenant', email: 'tenant@propertysphere.local' },
  { label: 'Facility', email: 'facility@propertysphere.local' },
  { label: 'Admin', email: 'admin@propertysphere.local' },
  { label: 'Demo Owner', email: 'demo.owner@propertysphere.local' },
  { label: 'Demo Tenant', email: 'demo.tenant@propertysphere.local' },
  { label: 'Demo Broker', email: 'demo.broker@propertysphere.local' },
];

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const { notify } = useToast();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ user: SessionUser; accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSession(data.user, data.accessToken);
      notify(`Welcome back, ${data.user.fullName}`, 'success');
      router.push(ROLE_REDIRECT[data.user.role] ?? '/');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign in failed');
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="card space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Sign In to PropertySphere</h1>
          <p className="text-sm text-slate-500 mt-1">Access your role-specific dashboard and workflows.</p>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{errorMsg}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">Email</label>
            <input id="email" type="email" {...register('email')} className="input-field" placeholder="you@example.com" />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">Password</label>
            <input id="password" type="password" {...register('password')} className="input-field" placeholder="••••••••" />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {process.env.NEXT_PUBLIC_HIDE_DEMO_LOGIN !== 'true' && (
          <div className="border-t border-slate-200 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Demo Quick Fill (Password: DemoPass123!)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setValue('email', acc.email);
                    setValue('password', 'DemoPass123!');
                  }}
                  className="btn-outline text-xs py-1.5 px-2"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-teal-700 hover:underline">Register</Link>
        </p>
      </div>
    </div>
  );
}
