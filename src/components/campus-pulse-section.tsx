import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

export function CampusPulseSection() {
  // Real data fetching would go here in a Server Component
  const stats = { studentsPresent: 0, totalStudents: 0, staffPresent: 0, totalStaff: 0, activeExeats: 0 };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold tracking-tight">Campus Pulse</h2>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Students Present</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.studentsPresent} / {stats.totalStudents}</p>
            <Link href="/attendance?tab=roll-call" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full mt-4")}>Take Attendance</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Staff Attendance</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.staffPresent} / {stats.totalStaff}</p>
            <Link href="/attendance?tab=staff" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full mt-4")}>Clock In</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Active Exeats</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.activeExeats}</p>
            <Link href="/attendance?tab=gate-pass" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full mt-4")}>Manage Passes</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Staff Directory</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mt-1 mb-6">Manage duties & profiles</p>
            <Link href="/staff" className={cn(buttonVariants({ variant: "default", size: "sm" }), "w-full")}>Open Directory</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
