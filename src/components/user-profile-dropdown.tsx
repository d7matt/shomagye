"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "@/actions/auth";
import { Badge } from "@/components/ui/badge";

import Image from "next/image";
export function UserProfileDropdown({
  fullName,
  email,
  role,
  avatarUrl,
}: {
  fullName: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "U";

  const firstName = fullName.split(" ")[0] || "Account";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border bg-background px-2.5 py-1 text-sm hover:bg-muted transition-colors"
      >
        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary overflow-hidden shrink-0">
          {avatarUrl ? (
            <Image src={avatarUrl} alt={fullName} width={28} height={28} unoptimized className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <span className="hidden sm:inline font-medium text-xs">{firstName}</span>
        <svg
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-lg border bg-background shadow-lg p-3 z-50 space-y-3">
          <div className="border-b pb-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm truncate">{fullName}</span>
              <Badge variant="secondary" className="text-[10px] uppercase shrink-0">
                {role}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground truncate">{email}</p>
          </div>

          <div className="space-y-1">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="block w-full rounded-md px-2.5 py-1.5 text-sm hover:bg-muted transition-colors"
            >
              My Profile & Settings
            </Link>

            <form action={signOut}>
              <button
                type="submit"
                className="w-full text-left rounded-md px-2.5 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
