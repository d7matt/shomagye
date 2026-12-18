import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function AuthGuard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, role")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.school_id || !profile.role) {
    redirect("/onboarding");
  }

  return null;
}
