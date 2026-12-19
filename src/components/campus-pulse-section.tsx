import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

export function CampusPulseSection() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold tracking-tight">Campus Pulse</h2>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Student Roll-Call</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">Mark daily attendance for classes</p>
            <Link
              href="/attendance?tab=roll-call"
              className={cn(buttonVariants({ size: "sm" }), "w-full")}
            >
              Take Attendance
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Staff Clock-In</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">Clock in staff members for the day</p>
            <Link
              href="/attendance?tab=staff"
              className={cn(buttonVariants({ size: "sm" }), "w-full")}
            >
              Clock In
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Boarding Gate Pass</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">Issue or clear student gate passes</p>
            <Link
              href="/attendance?tab=gate-pass"
              className={cn(buttonVariants({ size: "sm" }), "w-full")}
            >
              Manage Passes
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Staff Directory</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">Manage staff members and duties</p>
            <Link
              href="/staff"
              className={cn(buttonVariants({ size: "sm" }), "w-full")}
            >
              View Directory
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
