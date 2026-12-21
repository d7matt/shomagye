import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  type UserRole,
  ROLE_HOME_ROUTE,
  isUserRole,
} from "@/lib/auth/roles";

export async function getSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, school_id, role")
    .eq("id", user.id)
    .single();

  if (!profile || !isUserRole(profile.role)) {
    redirect("/login");
  }

  return {
    userId: profile.id as string,
    schoolId: profile.school_id as string | null,
    role: profile.role as UserRole,
  };
}

export async function requireRole(allowed: UserRole[]) {
  const profile = await getSessionProfile();
  if (!allowed.includes(profile.role)) {
    redirect(ROLE_HOME_ROUTE[profile.role]);
  }
  return profile;
}

export async function assertRole(allowed: UserRole[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, school_id, role")
    .eq("id", user.id)
    .single();

  if (!profile || !isUserRole(profile.role) || !allowed.includes(profile.role)) {
    throw new Error("Forbidden");
  }

  return {
    userId: profile.id as string,
    schoolId: profile.school_id as string | null,
    role: profile.role as UserRole,
  };
}
