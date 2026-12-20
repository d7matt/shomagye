import { Suspense } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardNav } from "@/components/dashboard-nav";
import { DashboardUserHeader, DashboardUserHeaderSkeleton } from "@/components/dashboard-user-header";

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
      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur-sm px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex flex-col leading-tight shrink-0">
            <span className="font-bold text-lg tracking-tight">Shomagye</span>
            <span className="hidden xl:inline text-[11px] text-muted-foreground">
              Thriving Schools. Connected Parents. Guided Learners.
            </span>
          </div>
          <DashboardNav />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Suspense fallback={<DashboardUserHeaderSkeleton />}>
            <DashboardUserHeader />
          </Suspense>
        </div>
      </header>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">{children}</main>
    </div>
  );
}
