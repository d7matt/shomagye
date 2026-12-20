import type { Metadata } from "next";
import { LandingPageClient } from "@/components/landing-page-client";

export const metadata: Metadata = {
  title: "Shomagye — School Finance, CBC/UNEB Academics & Operations for Ugandan Schools",
  description:
    "Unified school management platform built for Ugandan private schools. Track school fees, Director LPO approvals, PAYE/NSSF payroll, CBC & UNEB report cards, and parent WhatsApp links.",
};

export default function HomePage() {
  return <LandingPageClient />;
}
