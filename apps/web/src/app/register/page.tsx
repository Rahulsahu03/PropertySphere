'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@propertysphere/shared';
import type { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { useAuth, useToast, type SessionUser } from '@/components/Providers';

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const { notify } = useToast();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'PROSPECTIVE_TENANT' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ user: SessionUser; accessToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSession(data.user, data.accessToken);
      notify('Account created successfully!', 'success');
      router.push('/search');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="card space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Create Account</h1>
          <p className="text-sm text-slate-500 mt-1">Join PropertySphere as a Tenant, Owner, or Broker.</p>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{errorMsg}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input {...register('fullName')} className="input-field" placeholder="Jordan Taylor" />
            {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="email" {...register('email')} className="input-field" placeholder="jordan@example.com" />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="password" {...register('password')} className="input-field" placeholder="Minimum 8 characters" />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select {...register('role')} className="input-field">
              <option value="PROSPECTIVE_TENANT">Prospective Tenant</option>
              <option value="OWNER">Property Owner</option>
              <option value="BROKER">Broker</option>
            </select>
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
