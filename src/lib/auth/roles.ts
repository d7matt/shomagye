export type UserRole =
  | "super_admin"
  | "director"
  | "headteacher"
  | "bursar"
  | "accountant"
  | "procurement"
  | "teacher"
  | "parent"
  | "dos"
  | "support_staff";

export const ALL_ROLES: UserRole[] = [
  "super_admin",
  "director",
  "headteacher",
  "bursar",
  "accountant",
  "procurement",
  "teacher",
  "parent",
  "dos",
  "support_staff",
];

/** Default landing route after login / auth callback */
export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  super_admin: "/dashboard",
  director: "/dashboard",
  headteacher: "/dashboard",
  dos: "/academics",
  bursar: "/bursar",
  accountant: "/accountant",
  procurement: "/inventory",
  teacher: "/attendance",
  parent: "/dashboard",
  support_staff: "/dashboard",
};

/** Route-prefix allowlist used by both sidebar navigation and server guards */
export const ROUTE_ACCESS: Record<string, UserRole[]> = {
  "/dashboard": [
    "super_admin",
    "director",
    "headteacher",
    "dos",
    "bursar",
    "accountant",
    "procurement",
    "teacher",
    "support_staff",
  ],
  "/accountant": ["super_admin", "director", "headteacher", "accountant", "procurement"],
  "/bursar": ["super_admin", "director", "headteacher", "bursar", "accountant"],
  "/fees": ["super_admin", "director", "headteacher", "bursar", "accountant"],
  "/academics": ["super_admin", "director", "headteacher", "dos", "teacher"],
  "/attendance": ["super_admin", "director", "headteacher", "dos", "teacher"],
  "/students": ["super_admin", "director", "headteacher", "dos", "bursar", "teacher"],
  "/staff": ["super_admin", "director", "headteacher", "dos", "accountant"],
  "/inventory": ["super_admin", "director", "headteacher", "accountant", "procurement"],
  "/profile": ALL_ROLES,
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && ALL_ROLES.includes(value as UserRole);
}

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  const match = Object.keys(ROUTE_ACCESS).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!match) return true;
  return ROUTE_ACCESS[match].includes(role);
}
