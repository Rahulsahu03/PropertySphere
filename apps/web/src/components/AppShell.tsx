'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  FileCheck2,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from './Providers';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PUBLIC_NAV: NavItem[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Property Search', href: '/search', icon: Search },
  { label: 'Map Search', href: '/map', icon: MapPin },
];

function getRoleNav(role?: string): NavItem[] {
  if (!role) return [];
  const docsAndSettings: NavItem[] = [
    { label: 'Documents', href: '/documents', icon: FileText },
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  if (role === 'OWNER') {
    return [
      { label: 'Owner Dashboard', href: '/dashboard/owner', icon: LayoutDashboard },
      { label: 'Properties & Units', href: '/manage/properties', icon: Building2 },
      { label: 'Listings', href: '/manage/listings', icon: FileCheck2 },
      { label: 'Inquiries', href: '/manage/inquiries', icon: MessageSquare },
      { label: 'Site Visits', href: '/manage/visits', icon: Calendar },
      { label: 'Applications', href: '/manage/applications', icon: FileCheck2 },
      { label: 'Leases', href: '/leases', icon: FileText },
      { label: 'Rent & Payments', href: '/payments', icon: CreditCard },
      { label: 'Deposits', href: '/deposits', icon: ShieldCheck },
      { label: 'Maintenance', href: '/maintenance', icon: Wrench },
      { label: 'Analytics', href: '/analytics', icon: BarChart3 },
      ...docsAndSettings,
    ];
  }
  if (role === 'BROKER') {
    return [
      { label: 'Broker CRM', href: '/dashboard/broker', icon: LayoutDashboard },
      { label: 'Listings', href: '/manage/listings', icon: FileCheck2 },
      { label: 'Inquiries', href: '/manage/inquiries', icon: MessageSquare },
      { label: 'Site Visits', href: '/manage/visits', icon: Calendar },
      { label: 'Applications', href: '/manage/applications', icon: FileCheck2 },
      { label: 'Analytics', href: '/analytics', icon: BarChart3 },
      ...docsAndSettings,
    ];
  }
  if (role === 'FACILITY_MANAGER') {
    return [
      { label: 'Facility Dashboard', href: '/dashboard/facility', icon: LayoutDashboard },
      { label: 'Maintenance Tickets', href: '/maintenance', icon: Wrench },
      { label: 'Analytics', href: '/analytics', icon: BarChart3 },
      ...docsAndSettings,
    ];
  }
  if (role === 'PROSPECTIVE_TENANT') {
    return [
      { label: 'Tenant Portal', href: '/dashboard/tenant', icon: LayoutDashboard },
      { label: 'Inquiries', href: '/manage/inquiries', icon: MessageSquare },
      { label: 'Site Visits', href: '/manage/visits', icon: Calendar },
      { label: 'Applications', href: '/manage/applications', icon: FileCheck2 },
      ...docsAndSettings,
    ];
  }
  if (role === 'ACTIVE_TENANT') {
    return [
      { label: 'Tenant Portal', href: '/dashboard/tenant', icon: LayoutDashboard },
      { label: 'My Leases', href: '/leases', icon: FileText },
      { label: 'Rent & Payments', href: '/payments', icon: CreditCard },
      { label: 'Deposits', href: '/deposits', icon: ShieldCheck },
      { label: 'Maintenance', href: '/maintenance', icon: Wrench },
      ...docsAndSettings,
    ];
  }
  if (role === 'ADMIN') {
    return [
      { label: 'Admin Dashboard', href: '/dashboard/admin', icon: Shield },
      { label: 'Properties & Units', href: '/manage/properties', icon: Building2 },
      { label: 'Listings', href: '/manage/listings', icon: FileCheck2 },
      { label: 'Inquiries', href: '/manage/inquiries', icon: MessageSquare },
      { label: 'Site Visits', href: '/manage/visits', icon: Calendar },
      { label: 'Applications', href: '/manage/applications', icon: FileCheck2 },
      { label: 'Leases', href: '/leases', icon: FileText },
      { label: 'Rent & Payments', href: '/payments', icon: CreditCard },
      { label: 'Deposits', href: '/deposits', icon: ShieldCheck },
      { label: 'Maintenance', href: '/maintenance', icon: Wrench },
      { label: 'Analytics', href: '/analytics', icon: BarChart3 },
      ...docsAndSettings,
    ];
  }
  return [];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [...PUBLIC_NAV, ...getRoleNav(user?.role)];

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-navy-800 text-white shrink-0">
        <div className="flex h-16 items-center gap-2 px-6 border-b border-navy-700">
          <Building2 className="h-6 w-6 text-teal-500" />
          <span className="text-lg font-bold tracking-tight">PropertySphere</span>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-navy-700 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        {user && (
          <div className="border-t border-navy-700 p-4">
            <div className="text-xs text-teal-400 font-semibold uppercase tracking-wider">{user.role.replace('_', ' ')}</div>
            <div className="text-sm font-medium truncate">{user.fullName}</div>
            <div className="text-xs text-slate-400 truncate mb-3">{user.email}</div>
            <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg bg-navy-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-navy-600">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-navy-800 text-white">
            <div className="flex h-16 items-center justify-between px-6 border-b border-navy-700">
              <span className="font-bold">PropertySphere</span>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-navy-700"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/search" className="text-sm font-medium text-slate-600 hover:text-navy-700">
              Browse Listings
            </Link>
            <Link href="/map" className="hidden sm:inline text-sm font-medium text-slate-600 hover:text-navy-700">
              Map Explorer
            </Link>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 border border-teal-200">
                {user.fullName} ({user.role})
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="btn-outline text-xs py-1.5 px-3">Sign In</Link>
                <Link href="/register" className="btn-primary text-xs py-1.5 px-3">Get Started</Link>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
