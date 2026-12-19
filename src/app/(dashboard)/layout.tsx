import { Suspense } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { DashboardNav } from "@/components/dashboard-nav";
import { DashboardUserHeader, DashboardUserHeaderSkeleton } from "@/components/dashboard-user-header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background overflow-x-hidden">
      <Suspense fallback={null}>
        <AuthGuard />
      </Suspense>
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0 overflow-x-auto whitespace-nowrap">
          <div className="flex flex-col leading-tight shrink-0">
            <span className="font-semibold text-xl tracking-tight">Shomagye</span>
            <span className="text-xs text-muted-foreground">Thriving Schools. Connected Parents. Guided Learners.</span>
          </div>
          <DashboardNav />
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <Suspense fallback={<DashboardUserHeaderSkeleton />}>
            <DashboardUserHeader />
          </Suspense>
          <form action={signOut} className="shrink-0">
            <Button type="submit" variant="ghost" size="sm">Sign Out</Button>
          </form>
        </div>
      </header>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">{children}</main>
    </div>
  );
}
