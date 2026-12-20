"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STAT_CARDS = [
  {
    value: "3",
    title: "Curricula supported",
    subtitle: "Primary UNEB, Lower Sec CBC & UACE",
    bg: "bg-[#E6F4EA]",
    accent: "text-[#065F46]",
  },
  {
    value: "UGX 0",
    title: "Parent SMS & app cost",
    subtitle: "Instant WhatsApp magic links on any phone",
    bg: "bg-[#FDF3E7]",
    accent: "text-[#9A3412]",
  },
  {
    value: "3-Step",
    title: "Director LPO control",
    subtitle: "Approve every purchase before cash leaves",
    bg: "bg-[#E0F2F1]",
    accent: "text-[#0F766E]",
  },
  {
    value: "100%",
    title: "Uganda statutory ready",
    subtitle: "URA PAYE, 5%/10% NSSF, MoMo & SchoolPay",
    bg: "bg-[#FCECE8]",
    accent: "text-[#9F1239]",
  },
];

const PILOT_SCHOOLS = [
  { code: "KH", name: "Kampala Horizon Primary", badgeBg: "bg-[#064E3B] text-white" },
  { code: "SJ", name: "St. Jude Boarding SS", badgeBg: "bg-[#9A3412] text-white" },
  { code: "KM", name: "Kira Modern Academy", badgeBg: "bg-[#0F766E] text-white" },
  { code: "BS", name: "Bright Stars Nursery & Primary", badgeBg: "bg-[#B45309] text-white" },
  { code: "VH", name: "Victoria Hill High School", badgeBg: "bg-[#881337] text-white" },
  { code: "GP", name: "Grace Parents School Wakiso", badgeBg: "bg-[#1E3A8A] text-white" },
];

const PAIN_SOLUTIONS = [
  {
    problem: "Fee collection & bank slips are chaos",
    solution: "Auto-reconcile SchoolPay, MTN MoMo & Airtel with instant receipts",
    solutionBg: "bg-[#E6F4EA]",
  },
  {
    problem: "Too many menus confuse staff",
    solution: "Switch on only the modules your staff need right now",
    solutionBg: "bg-[#E0F2F1]",
  },
  {
    problem: "Can't afford a heavy upfront yearly bill",
    solution: "Pay per learner from UGX 1,500 a term — first term free",
    solutionBg: "bg-[#FDF3E7]",
  },
  {
    problem: "Report cards take 3 weeks & unpaid parents dodge fees",
    solution: "Batch A4 CBC/UNEB cards in 1 afternoon with auto fee-lock",
    solutionBg: "bg-[#FEF9C3]",
  },
  {
    problem: "School data lost or deleted if you stop paying",
    solution: "Your school owns 100% of its data — exportable anytime",
    solutionBg: "bg-[#FCECE8]",
  },
  {
    problem: "Unauthorized kitchen & store spending",
    solution: "Director approves every LPO on phone before money leaves",
    solutionBg: "bg-[#ECFDF5]",
  },
];

const MODULES = [
  {
    id: "fees",
    name: "Bursar & School Fees",
    tag: "Core",
    summary: "Day & Boarding fee structures, SchoolPay CSV import, MTN MoMo / Airtel reconciliation, and 1-click WhatsApp balance reminders.",
  },
  {
    id: "accountant",
    name: "Accountant, LPOs & Payroll",
    tag: "Director Favorite",
    summary: "Cash, Bank & MoMo wallets, 3-step Requisition -> Director Approval -> A4 LPO workflow, immutable audit reversals, and URA PAYE + 5%/10% NSSF payroll.",
  },
  {
    id: "academics",
    name: "CBC & UNEB Report Cards",
    tag: "Uganda Ready",
    summary: "Primary (D1–F9, Div 1–U), Lower Secondary CBC (1.0–3.0 AOIs, Basic/Moderate/Outstanding, 20% SBA + 80% EOT), UACE points, and automatic fee-balance locks.",
  },
  {
    id: "attendance",
    name: "Student & Staff Attendance",
    tag: "Live Pulse",
    summary: "1-click class roll-call with instant WhatsApp parent absence alerts, staff clock-in with 8:00 AM late detection, and boarding exeat gate passes.",
  },
  {
    id: "inventory",
    name: "Store & Kitchen Inventory",
    tag: "Zero Leakage",
    summary: "Track bags of posho, beans, cooking oil, printing paper, and school uniforms with Stock-In/Out logs and automatic low-stock reorder alerts.",
  },
  {
    id: "parents",
    name: "Zero-Download Parent Portal",
    tag: "UGX 0 SMS Cost",
    summary: "Share password-free WhatsApp Magic Links so parents check live fee balances, attendance, and fee-cleared report cards without installing an app.",
  },
];

const FAQS = [
  {
    q: "Do we need to install heavy desktop software on every school computer?",
    a: "No. Shomagye runs live in any phone, tablet, or office browser. When your bursar receipts a payment in the office, the Director sees it on their phone 1 second later—with zero sync conflicts or license-key headaches.",
  },
  {
    q: "Does it support Uganda's New Lower Secondary Curriculum (CBC) as well as Primary UNEB?",
    a: "Yes. Teachers enter Activities of Integration (AOIs) on the 1.0–3.0 scale with automatic Basic, Moderate, and Outstanding descriptors plus 20% SBA + 80% EOT weighting, alongside Primary D1–F9 aggregates and UACE points.",
  },
  {
    q: "How does the Report Card Fee-Balance Lock work?",
    a: "The Director or Headteacher sets a minimum fee clearance percentage (for example, 75%). Learners below that threshold have their printable and parent-portal report cards locked automatically until fees are cleared.",
  },
  {
    q: "What if our teachers are not confident with computers?",
    a: "Every 1-Term Free Pilot includes a hands-on in-person or live staff room training seminar for your bursar, DOS, and teachers—plus direct WhatsApp support from our Kampala team.",
  },
  {
    q: "What happens to our school data if we ever stop using Shomagye?",
    a: "Your school owns 100% of its data. You can export student records, fee statements, and ledger reports to CSV/PDF at any time, and we never delete or hold school records hostage.",
  },
];

export function LandingPageClient() {
  const [pupils, setPupils] = useState(250);
  const [activeModules, setActiveModules] = useState<string[]>([
    "fees",
    "accountant",
    "academics",
    "attendance",
  ]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoApproved, setDemoApproved] = useState(false);

  const ratePerPupil = pupils <= 200 ? 2000 : pupils <= 500 ? 1800 : 1500;
  const termTotal = pupils * ratePerPupil;

  function toggleModule(id: string) {
    setActiveModules((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((m) => m !== id) : prev) : [...prev, id]
    );
  }

  const whatsappPilotUrl = [
    "https://wa.me",
    "256762900282?text=" +
      encodeURIComponent(
        `Hello Daniel, I would like to book a Free 1-Term Pilot & demo of Shomagye for our school (~${pupils} students).`
      ),
  ].join("/");

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-stone-900">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#FAF9F5]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#064E3B] text-white flex items-center justify-center font-bold text-sm shadow-xs">
              S
            </div>
            <div className="leading-tight">
              <span className="font-bold text-lg tracking-tight text-[#064E3B] block">Shomagye</span>
              <span className="hidden sm:block text-[10px] text-stone-500">
                School Operations &amp; Finance
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600">
            <a href="#problems" className="hover:text-[#064E3B] transition-colors">Why Shomagye</a>
            <a href="#modules" className="hover:text-[#064E3B] transition-colors">Modules</a>
            <a href="#pricing" className="hover:text-[#064E3B] transition-colors">Pricing</a>
            <a href="#training" className="hover:text-[#064E3B] transition-colors">Training</a>
            <a href="#faq" className="hover:text-[#064E3B] transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-stone-700 hover:text-[#064E3B]">
                Log In
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="rounded-xl bg-[#064E3B] hover:bg-[#065F46] text-white">
                Start Free Term Pilot
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#064E3B]/20 bg-[#E6F4EA]/70 px-3.5 py-1.5 text-xs font-semibold text-[#064E3B]">
              <span className="h-2 w-2 rounded-full bg-[#B45309]" />
              <span>Built in Uganda for Nursery, Primary &amp; Secondary Schools</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900 leading-[1.12]">
              Run your school from anywhere.{" "}
              <span className="text-[#064E3B]">Account for every shilling.</span>
            </h1>

            <p className="text-base sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
              Shomagye unites school fees collection, Director LPO procurement approvals, Uganda PAYE/NSSF
              payroll, CBC &amp; UNEB report cards, and zero-download parent WhatsApp links in one fast
              workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/signup">
                <Button size="lg" className="rounded-xl font-semibold px-6 bg-[#064E3B] hover:bg-[#065F46] text-white">
                  Start 1-Term Free Pilot
                </Button>
              </Link>
              <a href={whatsappPilotUrl} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline" className="rounded-xl border-stone-300 bg-white hover:bg-stone-50">
                  WhatsApp Demo (0762 900 282)
                </Button>
              </a>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-stone-600 pt-1">
              <span>✓ 1 full term free pilot</span>
              <span>✓ Free staff room training seminar</span>
              <span>✓ No setup fee or credit card</span>
            </div>
          </div>

          {/* Interactive Live Command Preview Card */}
          <div className="lg:col-span-5">
            <Card className="py-0 rounded-3xl shadow-xl border-stone-200 bg-white overflow-hidden">
              <CardHeader className="border-b border-stone-100 bg-[#064E3B] text-white pb-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                    Director Live Command Center
                  </span>
                  <Badge className="text-[10px] bg-amber-400 text-stone-950 hover:bg-amber-400">
                    Term 1 2026
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-5 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl p-3.5 bg-[#E6F4EA]">
                    <div className="text-xs text-stone-600">Fees Collected</div>
                    <div className="text-lg font-extrabold text-[#064E3B] mt-0.5">USh 48.65M</div>
                    <div className="text-[11px] text-emerald-800">84% term clearance</div>
                  </div>
                  <div className="rounded-2xl p-3.5 bg-[#E0F2F1]">
                    <div className="text-xs text-stone-600">Campus Pulse Today</div>
                    <div className="text-lg font-extrabold text-[#0F766E] mt-0.5">96.4% Present</div>
                    <div className="text-[11px] text-teal-800">28/28 staff clocked in</div>
                  </div>
                </div>

                {/* Interactive LPO Approval Widget */}
                <div className="rounded-2xl bg-[#FDF3E7] border border-amber-300/60 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#9A3412]">
                      {demoApproved ? "LPO-2026-014 • Approved by Director" : "Pending LPO Approval"}
                    </span>
                    <Badge variant="outline" className="text-[10px] bg-white border-amber-300 text-[#9A3412]">
                      {demoApproved ? "APPROVED" : "AWAITING SIGN-OFF"}
                    </Badge>
                  </div>
                  <p className="text-xs text-stone-700">
                    Kitchen Posho &amp; Beans Restock • <strong>USh 2,650,000</strong>
                  </p>
                  <div className="pt-1">
                    <Button
                      size="sm"
                      className="h-8 text-xs rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white"
                      onClick={() => setDemoApproved((v) => !v)}
                    >
                      {demoApproved ? "Reset Demo" : "Tap to Approve LPO"}
                    </Button>
                  </div>
                </div>

                {/* Report Card Fee Lock Preview */}
                <div className="rounded-2xl bg-[#FCECE8]/80 p-3.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-xs text-[#9F1239]">S.3 CBC Report Cards</div>
                    <div className="text-[11px] text-stone-700">
                      Auto-locked below 75% fees paid
                    </div>
                  </div>
                  <Badge className="text-[10px] bg-white text-[#9F1239] border border-rose-200 hover:bg-white">
                    Fee-Lock Active
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 4 Warm-Tinted Stat Cards + Scrolling School Ticker */}
      <section className="py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STAT_CARDS.map((stat) => (
              <div
                key={stat.title}
                className={`${stat.bg} rounded-3xl p-7 border border-black/5 shadow-xs transition-transform hover:-translate-y-0.5`}
              >
                <div className={`text-4xl font-extrabold tracking-tight ${stat.accent}`}>
                  {stat.value}
                </div>
                <div className="font-bold text-stone-900 text-base mt-3">{stat.title}</div>
                <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                  {stat.subtitle}
                </p>
              </div>
            ))}
          </div>

          {/* Built for Ugandan Schools Ticker */}
          <div className="space-y-4 overflow-hidden">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
              Engineered for Ugandan Private Schools
            </p>
            <div className="relative w-full overflow-hidden py-1">
              <div className="animate-shomagye-marquee gap-4">
                {[...PILOT_SCHOOLS, ...PILOT_SCHOOLS].map((sch, i) => (
                  <div
                    key={`${sch.code}-${i}`}
                    className="inline-flex items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-xs border border-stone-200/80 shrink-0"
                  >
                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold ${sch.badgeBg}`}
                    >
                      {sch.code}
                    </span>
                    <span className="text-sm font-semibold text-stone-800 whitespace-nowrap">
                      {sch.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stacked Problem -> Solution Cards */}
      <section id="problems" className="py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
              Every school knows these headaches.
            </h2>
            <p className="text-stone-600 text-sm sm:text-base">
              We built Shomagye around the real problems directors, headteachers, bursars, and class
              teachers in Uganda told us about.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PAIN_SOLUTIONS.map((item) => (
              <div
                key={item.problem}
                className="rounded-3xl bg-white p-3.5 shadow-xs border border-stone-200/80 flex flex-col gap-2.5"
              >
                {/* Top Problem Pill */}
                <div className="rounded-2xl bg-[#F3F1EC] px-4 py-4 flex items-center gap-3">
                  <span className="h-6 w-6 rounded-full bg-white text-[#9F1239] flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                    ✕
                  </span>
                  <span className="text-sm font-semibold text-stone-800 leading-snug">
                    {item.problem}
                  </span>
                </div>

                {/* Bottom Solution Pill */}
                <div className={`rounded-2xl ${item.solutionBg} px-4 py-4 flex items-center gap-3 flex-1`}>
                  <span className="h-6 w-6 rounded-full bg-white text-[#065F46] flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                    ✓
                  </span>
                  <span className="text-sm font-semibold text-stone-900 leading-snug">
                    {item.solution}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Module Switcher */}
      <section id="modules" className="py-16 px-4 sm:px-6 border-t border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-extrabold tracking-tight text-stone-900">
                Start simple. Switch on modules as you grow.
              </h2>
              <p className="text-sm sm:text-base text-stone-600">
                Click any module below to preview your school&apos;s active workspace—no clutter for your staff.
              </p>
            </div>
            <Badge variant="outline" className="text-xs rounded-full px-3 py-1 border-[#064E3B]/30 text-[#064E3B]">
              {activeModules.length} of {MODULES.length} Modules Selected
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MODULES.map((m) => {
              const selected = activeModules.includes(m.id);
              return (
                <Card
                  key={m.id}
                  onClick={() => toggleModule(m.id)}
                  className={`cursor-pointer rounded-2xl transition-all ${
                    selected
                      ? "border-[#064E3B] ring-1 ring-[#064E3B]/25 bg-[#E6F4EA]/30"
                      : "border-stone-200 opacity-75 hover:opacity-100"
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={selected ? "default" : "outline"}
                        className={selected ? "text-[10px] bg-[#064E3B] hover:bg-[#064E3B]" : "text-[10px]"}
                      >
                        {selected ? "ACTIVE" : m.tag}
                      </Badge>
                      <span className="text-xs text-stone-500">
                        {selected ? "✓ Enabled" : "Click to enable"}
                      </span>
                    </div>
                    <CardTitle className="text-base pt-2">{m.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {m.summary}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Termly Pricing Calculator */}
      <section id="pricing" className="py-16 px-4 sm:px-6 border-t border-stone-200/80">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-extrabold tracking-tight text-stone-900">
              Simple termly pricing for Ugandan schools
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              Pay once per term based on active learners. Every tier includes all modules and WhatsApp support.
            </p>
          </div>

          <Card className="rounded-3xl p-6 sm:p-8 space-y-6 bg-white border-stone-200 shadow-xs">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label htmlFor="pupil-slider" className="text-sm font-medium">
                  How many learners are on your roll?
                </label>
                <span className="text-2xl font-extrabold text-[#064E3B]">
                  {pupils.toLocaleString()} students
                </span>
              </div>
              <input
                id="pupil-slider"
                type="range"
                min={50}
                max={1200}
                step={10}
                value={pupils}
                onChange={(e) => setPupils(Number(e.target.value))}
                className="w-full accent-[#064E3B] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-stone-500">
                <span>50 (Nursery / Small Primary)</span>
                <span>400 (Medium School)</span>
                <span>1,200+ (Large Campus)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-stone-100">
              <div className="p-4 rounded-2xl bg-[#F3F1EC]">
                <div className="text-xs text-stone-600">Rate Per Learner / Term</div>
                <div className="text-xl font-extrabold mt-1">UGX {ratePerPupil.toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#FDF3E7]">
                <div className="text-xs text-[#9A3412]">Estimated Termly Bill</div>
                <div className="text-xl font-extrabold text-[#9A3412] mt-1">
                  UGX {termTotal.toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#E6F4EA]">
                <div className="text-xs text-[#065F46]">First Term Pilot</div>
                <div className="text-xl font-extrabold text-[#064E3B] mt-1">UGX 0 (Free)</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-stone-500">
                Includes free CSV student migration, staff training seminar, and 7-year data export guarantee.
              </p>
              <Link href="/signup">
                <Button size="lg" className="rounded-xl bg-[#064E3B] hover:bg-[#065F46] text-white">
                  Start Your Free Term Pilot
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Staff Training & Onboarding Section */}
      <section id="training" className="py-16 px-4 sm:px-6 border-t border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <Badge className="bg-[#FDF3E7] text-[#9A3412] hover:bg-[#FDF3E7]">More Than Software</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-stone-900">
              We train your staff room so the system actually sticks.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              Most school software fails because teachers and bursars are handed passwords without training.
              During your 7-day onboarding, we import your student lists and train your team step by step.
            </p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li>✓ <strong>Free Staff Training Seminar:</strong> Practical hands-on sessions for Bursar, DOS &amp; Teachers.</li>
              <li>✓ <strong>Done-For-You Data Import:</strong> Send your existing Excel/CSV lists and fee structures—we load them.</li>
              <li>✓ <strong>Direct Kampala WhatsApp Support:</strong> Speak directly with the engineering team on <strong>0762 900 282</strong>.</li>
            </ul>
          </div>

          <Card className="rounded-3xl bg-[#FAF9F5] border-stone-200">
            <CardHeader>
              <CardTitle className="text-base text-[#064E3B]">7-Day School Go-Live Roadmap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="font-semibold">Day 1 — Setup &amp; Roles</span>
                <span className="text-stone-600">Director, Bursar &amp; DOS accounts</span>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="font-semibold">Day 2–3 — Students &amp; Fees</span>
                <span className="text-stone-600">CSV import &amp; termly invoicing</span>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="font-semibold">Day 4–5 — Wallets &amp; Store</span>
                <span className="text-stone-600">Cash/Bank/MoMo &amp; LPO approvals</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Day 6–7 — Staff Training &amp; Launch</span>
                <span className="text-stone-600">CBC/UNEB marks &amp; parent links</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 px-4 sm:px-6 border-t border-stone-200/80">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-center text-stone-900">
            Common Questions from Directors
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} className="overflow-hidden rounded-2xl bg-white border-stone-200">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full text-left px-5 py-4 font-semibold text-sm sm:text-base flex items-center justify-between gap-4 hover:bg-stone-50 transition-colors"
                  >
                    <span>{item.q}</span>
                    <span className="text-[#064E3B] text-lg font-bold">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <footer className="py-14 px-4 sm:px-6 bg-white border-t border-stone-200/80">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="rounded-3xl bg-[#064E3B] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="text-2xl font-extrabold tracking-tight">
                Ready to bring total visibility to your school?
              </h3>
              <p className="text-sm text-emerald-100">
                Start your risk-free 1-Term Pilot today or book an on-campus demonstration in Kampala, Kira,
                Wakiso, or Mukono.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button size="lg" className="rounded-xl font-semibold bg-amber-400 hover:bg-amber-300 text-stone-950">
                  Create School Account
                </Button>
              </Link>
              <a href={whatsappPilotUrl} target="_blank" rel="noreferrer">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-xl bg-transparent border-white/40 text-white hover:bg-white/15 hover:text-white"
                >
                  Chat on WhatsApp
                </Button>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 border-t border-stone-100 pt-6">
            <div>
              <strong className="text-stone-800">Shomagye</strong> — Unified School Operations, Finance &amp; Academic Intelligence • Made in Uganda
            </div>
            <div>
              Prepared &amp; Supported by <strong className="text-stone-800">Daniel NUWAMANYA</strong> • Tel / WhatsApp: <strong className="text-stone-800">0762 900 282</strong>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

