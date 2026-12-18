import { Suspense } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { DashboardNav } from "@/components/dashboard-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Suspense fallback={null}>
        <AuthGuard />
      </Suspense>
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="font-semibold text-xl tracking-tight">Shomagye</div>
          <DashboardNav />
        </div>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">Sign Out</Button>
        </form>
      </header>
      <main className="flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
