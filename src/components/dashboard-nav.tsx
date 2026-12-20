"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { useAuthRole } from "@/hooks/use-auth-role";
import { canAccessRoute, isUserRole } from "@/lib/auth/roles";

export function DashboardNav() {
  const pathname = usePathname();
  const role = useAuthRole();
  const [mobileOpen, setMobileOpen] = useState(false);

  const allLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/students", label: "Students" },
    { href: "/academics", label: "Academics" },
    { href: "/attendance", label: "Attendance" },
    { href: "/staff", label: "Staff" },
    { href: "/bursar/payments", label: "Bursar" },
    { href: "/fees", label: "Fees" },
    { href: "/accountant", label: "Accountant" },
    { href: "/inventory", label: "Store & Parents" },
  ];

  const links = allLinks.filter((l) => {
    if (!role || !isUserRole(role)) return l.href === "/dashboard";
    return canAccessRoute(role, l.href);
  });

  return (
    <>
      {/* Desktop Navigation: fits cleanly without horizontal scrollbar */}
      <nav className="hidden lg:flex items-center gap-0.5">
        {links.map((link) => {
          const isActive = pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap",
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

      {/* Mobile / Tablet Hamburger Button */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
          <span>Menu</span>
        </button>

        {mobileOpen && (
          <div className="absolute left-0 right-0 top-full border-b bg-background shadow-md px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 z-40">
            {links.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
