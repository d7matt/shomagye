"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { useAuthRole } from "@/hooks/use-auth-role";

export function DashboardNav() {
  const pathname = usePathname();
  const role = useAuthRole();

  const allLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/students", label: "Students" },
    { href: "/academics", label: "Academics" },
    { href: "/attendance", label: "Attendance" },
    { href: "/staff", label: "Staff" },
    { href: "/bursar/payments", label: "Bursar" },
    { href: "/fees", label: "Fees" },
    { href: "/accountant", label: "Accountant", roles: ["director", "headteacher", "bursar", "accountant"] },
    { href: "/inventory", label: "Store & Parents" },
  ];

  const links = allLinks.filter(l => !l.roles || (role && l.roles.includes(role)));

  return (
    <nav className="flex items-center gap-1 overflow-x-auto pb-2 -mb-2 min-w-0">
      {links.map((link) => {
        const isActive = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-md transition-colors shrink-0",
              isActive
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
