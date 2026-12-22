export const UserRole = {
  OWNER: 'OWNER',
  BROKER: 'BROKER',
  PROSPECTIVE_TENANT: 'PROSPECTIVE_TENANT',
  ACTIVE_TENANT: 'ACTIVE_TENANT',
  FACILITY_MANAGER: 'FACILITY_MANAGER',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ALL_ROLES: UserRole[] = Object.values(UserRole);

export type Permission =
  | 'property:create'
  | 'property:read:own'
  | 'property:read:all'
  | 'property:update:own'
  | 'unit:manage:own'
  | 'listing:create'
  | 'listing:read:public'
  | 'listing:manage:assigned'
  | 'inquiry:create'
  | 'inquiry:read:assigned'
  | 'inquiry:respond'
  | 'visit:schedule'
  | 'visit:manage'
  | 'application:create'
  | 'application:review'
  | 'application:approve'
  | 'lease:create'
  | 'lease:activate'
  | 'lease:read:own'
  | 'lease:renew'
  | 'lease:terminate'
  | 'payment:create'
  | 'payment:read:own'
  | 'deposit:manage'
  | 'maintenance:create'
  | 'maintenance:assign'
  | 'maintenance:resolve'
  | 'document:upload'
  | 'document:read:authorized'
  | 'analytics:read'
  | 'admin:users'
  | 'admin:audit'
  | 'admin:settings';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  OWNER: [
    'property:create',
    'property:read:own',
    'property:update:own',
    'unit:manage:own',
    'listing:create',
    'listing:read:public',
    'listing:manage:assigned',
    'inquiry:read:assigned',
    'inquiry:respond',
    'visit:manage',
    'application:review',
    'application:approve',
    'lease:create',
    'lease:activate',
    'lease:read:own',
    'lease:renew',
    'lease:terminate',
    'payment:read:own',
    'deposit:manage',
    'maintenance:create',
    'maintenance:assign',
    'maintenance:resolve',
    'document:upload',
    'document:read:authorized',
    'analytics:read',
  ],
  BROKER: [
    'listing:create',
    'listing:read:public',
    'listing:manage:assigned',
    'inquiry:read:assigned',
    'inquiry:respond',
    'visit:schedule',
    'visit:manage',
    'application:review',
    'document:upload',
    'document:read:authorized',
    'analytics:read',
  ],
  PROSPECTIVE_TENANT: [
    'listing:read:public',
    'inquiry:create',
    'visit:schedule',
    'application:create',
    'document:upload',
    'document:read:authorized',
  ],
  ACTIVE_TENANT: [
    'listing:read:public',
    'lease:read:own',
    'lease:renew',
    'payment:create',
    'payment:read:own',
    'maintenance:create',
    'document:upload',
    'document:read:authorized',
  ],
  FACILITY_MANAGER: [
    'property:read:own',
    'maintenance:create',
    'maintenance:assign',
    'maintenance:resolve',
    'document:upload',
    'document:read:authorized',
    'analytics:read',
  ],
  ADMIN: [
    'property:create',
    'property:read:own',
    'property:read:all',
    'property:update:own',
    'unit:manage:own',
    'listing:create',
    'listing:read:public',
    'listing:manage:assigned',
    'inquiry:create',
    'inquiry:read:assigned',
    'inquiry:respond',
    'visit:schedule',
    'visit:manage',
    'application:create',
    'application:review',
    'application:approve',
    'lease:create',
    'lease:activate',
    'lease:read:own',
    'lease:renew',
    'lease:terminate',
    'payment:create',
    'payment:read:own',
    'deposit:manage',
    'maintenance:create',
    'maintenance:assign',
    'maintenance:resolve',
    'document:upload',
    'document:read:authorized',
    'analytics:read',
    'admin:users',
    'admin:audit',
    'admin:settings',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
