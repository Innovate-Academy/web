import type { UserRole } from "./domain";
import type { SessionUser } from "./session";

export type Permission =
  | "admin:view"
  | "enrollments:read"
  | "enrollments:manage"
  | "payments:read"
  | "payments:refund"
  | "withdrawals:read"
  | "withdrawals:approve"
  | "courses:manage"
  | "cohorts:manage"
  | "waitlist:read"
  | "waitlist:notify"
  | "outbox:read"
  | "outbox:retry"
  | "audit:read"
  | "support:read"
  | "support:manage"
  | "applications:read"
  | "applications:decide"
  | "roles:manage"
  | "marketing:read"
  | "teacher:cohort_read";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  direccion: [
    "admin:view",
    "enrollments:read",
    "enrollments:manage",
    "payments:read",
    "payments:refund",
    "withdrawals:read",
    "withdrawals:approve",
    "courses:manage",
    "cohorts:manage",
    "waitlist:read",
    "waitlist:notify",
    "outbox:read",
    "outbox:retry",
    "audit:read",
    "support:read",
    "support:manage",
    "applications:read",
    "applications:decide",
    "roles:manage",
    "marketing:read",
    "teacher:cohort_read",
  ],
  administracion: [
    "admin:view",
    "enrollments:read",
    "enrollments:manage",
    "payments:read",
    "withdrawals:read",
    "withdrawals:approve",
    "courses:manage",
    "cohorts:manage",
    "waitlist:read",
    "waitlist:notify",
    "outbox:read",
    "outbox:retry",
    "applications:read",
  ],
  profesor: ["teacher:cohort_read"],
  soporte: ["admin:view", "support:read", "support:manage", "enrollments:read"],
  marketing: ["admin:view", "marketing:read"],
  desarrollo: ["admin:view", "outbox:read", "outbox:retry", "audit:read"],
};

function parseEmailEnv(envValue?: string): string[] {
  return (envValue ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getEnvRolesForEmail(email: string): UserRole[] {
  const normalized = email.trim().toLowerCase();
  const roles: UserRole[] = [];

  if (parseEmailEnv(process.env.DIRECCION_EMAILS).includes(normalized)) {
    roles.push("direccion");
  }
  if (parseEmailEnv(process.env.ADMIN_EMAILS).includes(normalized)) {
    roles.push("administracion");
  }
  if (parseEmailEnv(process.env.PROFESOR_EMAILS).includes(normalized)) {
    roles.push("profesor");
  }
  if (parseEmailEnv(process.env.SOPORTE_EMAILS).includes(normalized)) {
    roles.push("soporte");
  }
  if (parseEmailEnv(process.env.MARKETING_EMAILS).includes(normalized)) {
    roles.push("marketing");
  }
  if (parseEmailEnv(process.env.DESARROLLO_EMAILS).includes(normalized)) {
    roles.push("desarrollo");
  }

  return roles;
}

export function hasPermission(roles: UserRole[], permission: Permission): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
}

export function getPrimaryRoleLabel(roles: UserRole[]): string {
  if (roles.includes("direccion")) return "direccion";
  if (roles.includes("administracion")) return "administracion";
  if (roles.includes("soporte")) return "soporte";
  if (roles.includes("profesor")) return "profesor";
  if (roles.includes("marketing")) return "marketing";
  if (roles.includes("desarrollo")) return "desarrollo";
  return "alumno";
}

export function isAuthorizedSession(
  user: SessionUser | null,
  roles: UserRole[],
  permission: Permission
): { ok: true; user: SessionUser } | { ok: false; status: 401 | 403; error: string } {
  if (!user) {
    return { ok: false, status: 401, error: "No autenticado." };
  }
  if (!hasPermission(roles, permission)) {
    return { ok: false, status: 403, error: "Sin permiso para esta acción." };
  }
  return { ok: true, user };
}
