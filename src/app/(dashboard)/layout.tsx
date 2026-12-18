import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-background px-6 py-4 flex items-center justify-between">
        <nav className="flex items-center gap-4">
          <Link href="/dashboard" className="text-lg font-semibold">Dashboard</Link>
          <Link href="/bursar/payments" className="text-muted-foreground hover:text-foreground">Bursar</Link>
          <Link href="/fees" className="text-muted-foreground hover:text-foreground">Fees</Link>
        </nav>
        <form action={signOut}>
          <Button type="submit" variant="ghost">Sign Out</Button>
        </form>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
