import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { UserProfileDropdown } from "@/components/user-profile-dropdown";

export async function DashboardUserHeader() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("full_name, avatar_url, role").eq("id", user.id).single()
    : { data: null };
  const typedProfile = profile as { full_name?: string; avatar_url?: string; role?: string } | null;

  if (!user || !typedProfile) return null;

  return (
    <UserProfileDropdown
      fullName={typedProfile.full_name || "User"}
      email={user.email || ""}
      role={typedProfile.role || "User"}
      avatarUrl={typedProfile.avatar_url || null}
    />
  );
}

export function DashboardUserHeaderSkeleton() {
  return <Skeleton className="h-9 w-24 rounded-full" />;
}
