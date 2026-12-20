"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

  const whatsappPilotUrl = ["https://wa.me", "256762900282?text=" + encodeURIComponent(`Hello Daniel, I would like to book a Free 1-Term Pilot & demo of Shomagye for our school (~${pupils} students).`)].join("/");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
              S
            </div>
            <div className="leading-tight">
              <span className="font-bold text-lg tracking-tight block">Shomagye</span>
              <span className="hidden sm:block text-[10px] text-muted-foreground">
                School Operations & Finance
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#problems" className="hover:text-foreground transition-colors">Why Shomagye</a>
            <a href="#modules" className="hover:text-foreground transition-colors">Modules</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#training" className="hover:text-foreground transition-colors">Training</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">Log In</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Start Free Term Pilot</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 border-b bg-gradient-to-b from-muted/40 to-background">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Built in Uganda for Nursery, Primary & Secondary Schools</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
              Run your school from anywhere. Account for every shilling.
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Shomagye unites school fees collection, Director LPO procurement approvals, Uganda PAYE/NSSF
              payroll, CBC &amp; UNEB report cards, and zero-download parent WhatsApp links in one fast
              workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/signup">
                <Button size="lg" className="font-semibold">
                  Start 1-Term Free Pilot
                </Button>
              </Link>
              <a href={whatsappPilotUrl} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">
                  WhatsApp Demo (0762 900 282)
                </Button>
              </a>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground pt-2">
              <span>✓ 1 full term free pilot</span>
              <span>✓ Free staff room training seminar</span>
              <span>✓ No setup fee or credit card</span>
            </div>
          </div>

          {/* Interactive Live Command Preview Card */}
          <div className="lg:col-span-5">
            <Card className="shadow-xl border-primary/15">
              <CardHeader className="border-b bg-muted/30 pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Director Live Command Center
                  </span>
                  <Badge variant="secondary" className="text-[10px]">Term 1 2026</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3 bg-background">
                    <div className="text-xs text-muted-foreground">Fees Collected</div>
                    <div className="text-lg font-bold text-emerald-700 mt-0.5">USh 48,650,000</div>
                    <div className="text-[11px] text-muted-foreground">84% term clearance</div>
                  </div>
                  <div className="rounded-lg border p-3 bg-background">
                    <div className="text-xs text-muted-foreground">Campus Pulse Today</div>
                    <div className="text-lg font-bold mt-0.5">96.4% Present</div>
                    <div className="text-[11px] text-muted-foreground">28/28 staff clocked in</div>
                  </div>
                </div>

                {/* Interactive LPO Approval Widget */}
                <div className="rounded-lg border border-amber-500/40 bg-amber-50/40 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      {demoApproved ? "LPO-2026-014 • Approved by Director" : "Pending LPO Approval"}
                    </span>
                    <Badge variant={demoApproved ? "secondary" : "outline"} className="text-[10px]">
                      {demoApproved ? "APPROVED" : "AWAITING SIGN-OFF"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Kitchen Posho &amp; Beans Restock • <strong>USh 2,650,000</strong>
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setDemoApproved((v) => !v)}
                    >
                      {demoApproved ? "Reset Demo" : "Tap to Approve LPO"}
                    </Button>
                  </div>
                </div>

                {/* Report Card Fee Lock Preview */}
                <div className="rounded-lg border p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-xs">S.3 CBC Report Cards</div>
                    <div className="text-[11px] text-muted-foreground">
                      Auto-locked below 75% fees paid
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[10px]">Fee-Lock Active</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Key Metrics Bar */}
      <section className="border-b py-8 px-4 sm:px-6 bg-background">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-bold">3 Curricula</div>
            <div className="text-xs text-muted-foreground mt-1">Primary UNEB, Lower Sec CBC &amp; UACE</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold">UGX 0</div>
            <div className="text-xs text-muted-foreground mt-1">Parent WhatsApp Magic-Link Alerts</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold">3-Step LPO</div>
            <div className="text-xs text-muted-foreground mt-1">Director Sign-Off Before Cash Leaves</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold">1 Afternoon</div>
            <div className="text-xs text-muted-foreground mt-1">Batch A4 Report Cards Instead of 3 Weeks</div>
          </div>
        </div>
      </section>

      {/* Problems We Solve */}
      <section id="problems" className="py-16 px-4 sm:px-6 border-b">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Built around real Ugandan school headaches</h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              Designed with Ugandan Directors, Headteachers, Bursars, and Directors of Studies to stop
              leakage and save weeks of manual paperwork.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Uncollected Fees &amp; Fake Slips</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Reconcile SchoolPay, MTN MoMo, Airtel Money, and bank slips cleanly, send 1-tap WhatsApp
                balance reminders, and auto-lock report cards until fees are cleared.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Unauthorized Campus Spending</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Every kitchen, stationery, or maintenance purchase goes through a digital requisition and
                Director approval before an LPO is printed or wallet cash is spent.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Complex CBC &amp; UNEB Grading</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Teachers enter 1.0–3.0 AOIs or BOT/MOT/EOT marks once; Shomagye calculates Basic/Moderate/Outstanding
                descriptors, Divisions, and A4 report cards instantly.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Interactive Module Switcher */}
      <section id="modules" className="py-16 px-4 sm:px-6 border-b bg-muted/20">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-bold tracking-tight">Start simple. Switch on modules as you grow.</h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Click any module below to preview your school&apos;s active workspace—no clutter for your staff.
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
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
                  className={`cursor-pointer transition-all ${
                    selected ? "border-primary ring-1 ring-primary/30 bg-background" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={selected ? "default" : "outline"} className="text-[10px]">
                        {selected ? "ACTIVE" : m.tag}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{selected ? "✓ Enabled" : "Click to enable"}</span>
                    </div>
                    <CardTitle className="text-base pt-2">{m.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {m.summary}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Termly Pricing Calculator */}
      <section id="pricing" className="py-16 px-4 sm:px-6 border-b">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Simple termly pricing for Ugandan schools</h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Pay once per term based on active learners. Every tier includes all modules and WhatsApp support.
            </p>
          </div>

          <Card className="p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label htmlFor="pupil-slider" className="text-sm font-medium">
                  How many learners are on your roll?
                </label>
                <span className="text-2xl font-bold">{pupils.toLocaleString()} students</span>
              </div>
              <input
                id="pupil-slider"
                type="range"
                min={50}
                max={1200}
                step={10}
                value={pupils}
                onChange={(e) => setPupils(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>50 (Nursery / Small Primary)</span>
                <span>400 (Medium School)</span>
                <span>1,200+ (Large Campus)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t">
              <div className="p-4 rounded-lg bg-muted/40">
                <div className="text-xs text-muted-foreground">Rate Per Learner / Term</div>
                <div className="text-xl font-bold mt-1">UGX {ratePerPupil.toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="text-xs text-muted-foreground">Estimated Termly Bill</div>
                <div className="text-xl font-bold text-primary mt-1">UGX {termTotal.toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-lg bg-muted/40">
                <div className="text-xs text-muted-foreground">First Term Pilot</div>
                <div className="text-xl font-bold text-emerald-700 mt-1">UGX 0 (Free)</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-muted-foreground">
                Includes free CSV student migration, staff training seminar, and 7-year data export guarantee.
              </p>
              <Link href="/signup">
                <Button size="lg">Start Your Free Term Pilot</Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Staff Training & Onboarding Section */}
      <section id="training" className="py-16 px-4 sm:px-6 border-b bg-muted/20">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <Badge variant="secondary">More Than Software</Badge>
            <h2 className="text-3xl font-bold tracking-tight">
              We train your staff room so the system actually sticks.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Most school software fails because teachers and bursars are handed passwords without training.
              During your 7-day onboarding, we import your student lists and train your team step by step.
            </p>
            <ul className="space-y-2 text-sm">
              <li>✓ <strong>Free Staff Training Seminar:</strong> Practical hands-on sessions for Bursar, DOS &amp; Teachers.</li>
              <li>✓ <strong>Done-For-You Data Import:</strong> Send your existing Excel/CSV lists and fee structures—we load them.</li>
              <li>✓ <strong>Direct Kampala WhatsApp Support:</strong> Speak directly with the engineering team on <strong>0762 900 282</strong>.</li>
            </ul>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">7-Day School Go-Live Roadmap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium">Day 1 — Setup &amp; Roles</span>
                <span className="text-muted-foreground">Director, Bursar &amp; DOS accounts</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium">Day 2–3 — Students &amp; Fees</span>
                <span className="text-muted-foreground">CSV import &amp; termly invoicing</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium">Day 4–5 — Wallets &amp; Store</span>
                <span className="text-muted-foreground">Cash/Bank/MoMo &amp; LPO approvals</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Day 6–7 — Staff Training &amp; Launch</span>
                <span className="text-muted-foreground">CBC/UNEB marks &amp; parent links</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 px-4 sm:px-6 border-b">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-3xl font-bold tracking-tight text-center">Common Questions from Directors</h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full text-left px-5 py-4 font-medium text-sm sm:text-base flex items-center justify-between gap-4 hover:bg-muted/40 transition-colors"
                  >
                    <span>{item.q}</span>
                    <span className="text-muted-foreground text-lg">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t pt-3">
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
      <footer className="py-14 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="rounded-2xl border bg-background p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="text-2xl font-bold tracking-tight">Ready to bring total visibility to your school?</h3>
              <p className="text-sm text-muted-foreground">
                Start your risk-free 1-Term Pilot today or book an on-campus demonstration in Kampala, Kira,
                Wakiso, or Mukono.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button size="lg">Create School Account</Button>
              </Link>
              <a href={whatsappPilotUrl} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">Chat on WhatsApp</Button>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground border-t pt-6">
            <div>
              <strong>Shomagye</strong> — Unified School Operations, Finance &amp; Academic Intelligence • Made in Uganda
            </div>
            <div>
              Prepared &amp; Supported by <strong>Daniel NUWAMANYA</strong> • Tel / WhatsApp: <strong>0762 900 282</strong>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}


