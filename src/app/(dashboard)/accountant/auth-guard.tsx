import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function AccountantAuthGuard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const typedProfile = profile as { role?: string } | null;
  const role = typedProfile?.role;
  const allowed = ["director", "headteacher", "bursar", "accountant", "super_admin"];

  if (!role || !allowed.includes(role)) {
    redirect("/dashboard");
  }

  return null;
}
