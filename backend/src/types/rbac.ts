export const ROLES = ['customer', 'seller', 'admin', 'delivery', 'support'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  'product:create': ['seller', 'admin'],
  'product:delete': ['seller', 'admin'],
  'order:refund': ['admin', 'support'],
  'coupon:manage': ['admin'],
  'user:manage': ['admin'],
  'analytics:view': ['seller', 'admin'],
  'order:fulfil': ['seller', 'admin', 'delivery'],
  'review:moderate': ['admin', 'support'],
} as const;
export type Permission = keyof typeof PERMISSIONS;

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}
