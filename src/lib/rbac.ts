/**
 * Single Source of Truth for Canonical RBAC Roles & Permissions across the Supply Chain ERP UI.
 * Matches backend RoleConstants (5 canonical roles).
 */

export const CANONICAL_ROLES = [
  "ROLE_ADMIN",
  "ROLE_PROCUREMENT",
  "ROLE_FINANCE",
  "ROLE_QUALITY",
  "ROLE_WAREHOUSE",
] as const;

export type CanonicalRole = (typeof CANONICAL_ROLES)[number];

export interface RoleMetadata {
  role: CanonicalRole;
  code: string;
  label: string;
  department: string;
  defaultRoute: string;
}

export const ROLE_METADATA: Record<CanonicalRole, RoleMetadata> = {
  ROLE_ADMIN: {
    role: "ROLE_ADMIN",
    code: "ADMIN",
    label: "System Administrator",
    department: "Administration",
    defaultRoute: "/",
  },
  ROLE_PROCUREMENT: {
    role: "ROLE_PROCUREMENT",
    code: "PROCUREMENT",
    label: "Procurement Officer",
    department: "Procurement",
    defaultRoute: "/procurement/orders",
  },
  ROLE_FINANCE: {
    role: "ROLE_FINANCE",
    code: "FINANCE",
    label: "Finance & AP Controller",
    department: "Finance",
    defaultRoute: "/finance/invoices",
  },
  ROLE_QUALITY: {
    role: "ROLE_QUALITY",
    code: "QUALITY",
    label: "Quality Assurance",
    department: "Quality",
    defaultRoute: "/quality/inspections",
  },
  ROLE_WAREHOUSE: {
    role: "ROLE_WAREHOUSE",
    code: "WAREHOUSE",
    label: "Warehouse & Receiving",
    department: "Warehouse",
    defaultRoute: "/finance/nir",
  },
};

export const ROLE_OPTIONS: RoleMetadata[] = CANONICAL_ROLES.map((r) => ROLE_METADATA[r]);

export type AppModule =
  | "home"
  | "dashboard"
  | "procurement_orders"
  | "procurement_create"
  | "finance_invoices"
  | "finance_reconciliation"
  | "finance_nir"
  | "finance_payments"
  | "quality_suppliers"
  | "quality_inspections"
  | "quality_ncr"
  | "system_documents"
  | "system_datarest";

export type AppAction =
  | "po:create"
  | "po:approve"
  | "po:reject"
  | "po:send"
  | "po:confirm_supplier"
  | "po:deliver"
  | "po:receive"
  | "po:cancel"
  | "po:plan_lot"
  | "po:inspect_lot"
  | "invoice:create"
  | "invoice:reconcile"
  | "payment:create"
  | "payment:approve"
  | "supplier:create"
  | "supplier:manage"
  | "inspection:manage"
  | "ncr:manage"
  | "document:upload"
  | "document:delete"
  | "admin:impersonate";

export const MODULE_ROLES: Record<AppModule, readonly CanonicalRole[]> = {
  home: ["ROLE_ADMIN", "ROLE_PROCUREMENT", "ROLE_FINANCE", "ROLE_QUALITY", "ROLE_WAREHOUSE"],
  dashboard: ["ROLE_ADMIN", "ROLE_PROCUREMENT", "ROLE_FINANCE", "ROLE_QUALITY", "ROLE_WAREHOUSE"],
  procurement_orders: ["ROLE_ADMIN", "ROLE_PROCUREMENT", "ROLE_WAREHOUSE"],
  procurement_create: ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  finance_invoices: ["ROLE_ADMIN", "ROLE_FINANCE"],
  finance_reconciliation: ["ROLE_ADMIN", "ROLE_FINANCE"],
  finance_nir: ["ROLE_ADMIN", "ROLE_FINANCE", "ROLE_WAREHOUSE", "ROLE_PROCUREMENT"],
  finance_payments: ["ROLE_ADMIN", "ROLE_FINANCE"],
  quality_suppliers: ["ROLE_ADMIN", "ROLE_QUALITY", "ROLE_PROCUREMENT"],
  quality_inspections: ["ROLE_ADMIN", "ROLE_QUALITY", "ROLE_WAREHOUSE"],
  quality_ncr: ["ROLE_ADMIN", "ROLE_QUALITY"],
  system_documents: [
    "ROLE_ADMIN",
    "ROLE_PROCUREMENT",
    "ROLE_FINANCE",
    "ROLE_QUALITY",
    "ROLE_WAREHOUSE",
  ],
  system_datarest: ["ROLE_ADMIN"],
};

export const ACTION_ROLES: Record<AppAction, readonly CanonicalRole[]> = {
  "po:create": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:approve": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:reject": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:send": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:confirm_supplier": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:deliver": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:receive": ["ROLE_ADMIN", "ROLE_WAREHOUSE"],
  "po:cancel": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:plan_lot": ["ROLE_ADMIN", "ROLE_PROCUREMENT"],
  "po:inspect_lot": ["ROLE_ADMIN", "ROLE_QUALITY"],
  "invoice:create": ["ROLE_ADMIN", "ROLE_FINANCE"],
  "invoice:reconcile": ["ROLE_ADMIN", "ROLE_FINANCE"],
  "payment:create": ["ROLE_ADMIN", "ROLE_FINANCE"],
  "payment:approve": ["ROLE_ADMIN", "ROLE_FINANCE"],
  "supplier:create": ["ROLE_ADMIN", "ROLE_QUALITY"],
  "supplier:manage": ["ROLE_ADMIN", "ROLE_QUALITY"],
  "inspection:manage": ["ROLE_ADMIN", "ROLE_QUALITY", "ROLE_WAREHOUSE"],
  "ncr:manage": ["ROLE_ADMIN", "ROLE_QUALITY"],
  "document:upload": [
    "ROLE_ADMIN",
    "ROLE_PROCUREMENT",
    "ROLE_FINANCE",
    "ROLE_QUALITY",
    "ROLE_WAREHOUSE",
  ],
  "document:delete": ["ROLE_ADMIN"],
  "admin:impersonate": ["ROLE_ADMIN"],
};

/**
 * Normalizes a raw role string into a canonical role.
 * Returns null if the role is not one of the 5 canonical roles.
 */
export function normalizeRole(rawRole?: string | null): CanonicalRole | null {
  if (!rawRole) return null;
  const upper = rawRole.trim().toUpperCase();
  const prefixed = upper.startsWith("ROLE_") ? upper : `ROLE_${upper}`;
  if ((CANONICAL_ROLES as readonly string[]).includes(prefixed)) {
    return prefixed as CanonicalRole;
  }
  return null;
}

export function isAdminRole(role?: string | null): boolean {
  return normalizeRole(role) === "ROLE_ADMIN";
}

export function hasRole(
  currentRole: string | null | undefined,
  allowedRoles?: readonly string[]
): boolean {
  const normalized = normalizeRole(currentRole);
  if (!normalized) return false;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (normalized === "ROLE_ADMIN") return true;
  return allowedRoles.some((allowed) => normalizeRole(allowed) === normalized);
}

export function canAccessModule(
  currentRole: string | null | undefined,
  module: AppModule
): boolean {
  return hasRole(currentRole, MODULE_ROLES[module]);
}

export function canPerformAction(
  currentRole: string | null | undefined,
  action: AppAction
): boolean {
  return hasRole(currentRole, ACTION_ROLES[action]);
}

export function getDefaultRouteForRole(role?: string | null): string {
  const normalized = normalizeRole(role);
  return normalized ? ROLE_METADATA[normalized].defaultRoute : "/login";
}

export function getRoleLabel(role?: string | null): string {
  const normalized = normalizeRole(role);
  return normalized ? ROLE_METADATA[normalized].label : "Unknown Role";
}

export function getRoleCode(role?: string | null): string {
  const normalized = normalizeRole(role);
  return normalized ? ROLE_METADATA[normalized].code : "UNKNOWN";
}
