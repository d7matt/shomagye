import { requireRole } from "@/lib/auth/guards";
import type { UserRole } from "@/lib/auth/roles";

export async function RoleGate({ allowed }: { allowed: UserRole[] }) {
  await requireRole(allowed);
  return null;
}
