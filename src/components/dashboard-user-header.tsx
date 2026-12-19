import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export async function DashboardUserHeader() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("full_name, avatar_url, role").eq("id", user.id).single() : { data: null };
  const typedProfile = profile as { full_name?: string; avatar_url?: string; role?: string } | null;

  if (!user || !typedProfile) return null;

  const initials = typedProfile.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'U';

  return (
    <Link href="/profile" className="flex items-center gap-2 pr-4 hover:opacity-80 transition-opacity">
      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary overflow-hidden">
        {typedProfile.avatar_url ? <img src={typedProfile.avatar_url} alt="Profile" className="h-full w-full rounded-full object-cover" /> : initials}
      </div>
      <div className="flex flex-col text-xs leading-tight">
        <span className="font-medium">{typedProfile.full_name}</span>
        <span className="text-muted-foreground">{user.email}</span>
      </div>
      <Badge variant="secondary">{typedProfile.role || 'User'}</Badge>
    </Link>
  );
}

export function DashboardUserHeaderSkeleton() {
  return <Skeleton className="h-8 w-48 rounded-full" />;
}
