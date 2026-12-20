# SHOMAGYE — Complete User Guide & Staff Training Manual
**Unified School Operations, Finance & Academic Intelligence Platform**  
**Live Portal:** `https://vercel.app`  
**Prepared by:** Daniel NUWAMANYA • **Tel:** `0762900282`  

---

## 1. System Overview & Role-Based Access

**Shomagye** connects school leadership, finance, academics, storekeeping, and parents on one multi-tenant cloud workspace designed for Ugandan private schools (Nursery, Primary, Lower Secondary CBC, and Upper Secondary UACE).

### Accessing the System
1. Open Chrome, Edge, or Safari on any computer, tablet, or smartphone and visit **`https://vercel.app`**.
2. Enter your institutional **Email Address** and **Password** (minimum 8 characters), then click **Sign In**.
3. Click your **Profile Avatar** in the top-right corner at any time to view your assigned role, update your profile (`/profile`), or **Sign Out**.

### Staff Role Permissions Matrix

| Role | Permitted Modules & Key Actions |
| :--- | :--- |
| **Director / Super Admin** | Full access across all modules; exclusive authority to **Approve/Reject LPO Procurements**, **Post Monthly Payroll**, and toggle **Report Card Fee-Lock Overrides**. |
| **Headteacher / DOS** | Dashboard overview, Students, Academics (Subjects, Marks, Report Cards, Fee-Lock Settings), Attendance, Staff, and Store & Parents. |
| **Bursar** | Fee Structures, Student Billing, SchoolPay CSV Imports, MoMo Reconciliation, Official Receipts, WhatsApp Fee Reminders, and Accountant views. |
| **Accountant** | Finance Wallets (`Cash`, `Bank`, `MTN MoMo`, `Airtel Money`), Expenses & Reversals, Non-Fee Income, LPO Requisitions, Termly P&L, and Payroll Preparation. |
| **Teacher / Support Staff** | Students directory, Academics mark entry (`BOT/MOT/EOT` & `CBC AOIs`), Daily Class Roll-Call, Staff Clock-In, Boarding Gate Passes, and Store Inventory. |
| **Parent (Zero-Login)** | Accesses their child's live Fees Statement, Recent Attendance, and Fee-Cleared Report Card via a secure WhatsApp Magic Link (`/parent/[token]`). |

---

## 2. Director's Live Command Center (`/dashboard`)

Designed for 60-second executive oversight from your phone or office PC:
1. **Pending Procurement Approvals Banner:** Appears automatically whenever a department raises a purchase requisition. Review the LPO number, supplier, department, and `USh` total, then tap **Approve** or **Reject**.
2. **Financial KPI Strip:** Displays live **Total Collected**, **Pending Reconciliation** (unmatched MoMo transactions), **SchoolPay vs. MoMo** split, and **Fee Compliance** (total outstanding arrears in `USh`).
3. **Campus Pulse:** Shows real-time daily student roll-call percentages, staff clock-in totals, and active boarding students out on exeat gate passes.

---

## 3. Students, Staff & Daily Attendance (`/students`, `/staff`, `/attendance`)

### A. Managing Students (`/students`)
* **Enroll a Learner:** Click **Add Student** and enter Full Name, Admission Number (e.g., `SHM-2026-001`), Gender, Residency (`Day` or `Boarding`), Class (`Baby`–`P.7`, `S.1`–`S.6`), Stream, Guardian Name, and Ugandan Phone (`07...`).
* **Bulk CSV Import:** Upload a `.csv` spreadsheet at the start of term to onboard hundreds of learners in seconds.

### B. Managing Staff (`/staff`)
* Maintain active profiles for teaching and support staff including **Staff ID**, **Department**, **System Role**, **Phone**, and **Monthly Basic Salary (`USh`)** (which feeds directly into the Payroll Engine).

### C. Daily Roll-Call, Clock-In & Boarding Exeat (`/attendance`)
1. **Student Class Roll-Call:** Select the **Date** and **Class**, click **Mark All Present**, and only toggle the 2–3 learners who are `Absent` or `Late`. Click **WhatsApp Parent** beside any absent learner to send an instant notice.
2. **Staff Clock-In:** Staff tap **Clock In Now** upon arrival (automatically flagging arrivals after **08:00 AM EAT** as `Late`) and **Clock Out** at departure.
3. **Boarding Gate Pass (Exeat):** Record the learner's reason for leaving campus, the **Guardian Picking Name, Phone, and NIN**, and expected return time; mark **Returned** once back at the gate.

---

## 4. Bursar & School Fees Collection (`/fees`, `/bursar/payments`)

1. **Create Termly Fee Structures (`/fees`):** Define fees by term (e.g., *Day Scholar Tuition — USh 500,000*, *Boarding Tuition — USh 950,000*) and click **Bill Active Students** to generate invoices automatically.
2. **Record Payments & Issue Receipts (`/bursar/payments`):**
   * **Manual Desk Entry:** Select the learner, enter `Amount Paid (USh)`, choose channel (`Cash`, `Bank Deposit`, `MTN MoMo`, `Airtel Money`, `SchoolPay`), enter slip/transaction reference, and print or share the official receipt.
   * **Bulk SchoolPay & MoMo Import:** Upload SchoolPay CSV files or approve incoming Mobile Money webhook payments in the reconciliation queue.
3. **1-Click WhatsApp Defaulter Reminders:** Click **WhatsApp Reminder** on any unpaid/partial invoice to open a pre-filled `wa.me` message showing total billed, amount paid, and exact remaining balance in `USh`.

---

## 5. Accountant, 3-Step Procurement & Statutory Payroll (`/accountant`)

### A. Wallets, Expenses & Immutable Audit Trail
* Track live balances across **Cash at Office**, **Bank Account**, **MTN MoMo Wallet**, and **Airtel Money**.
* Record categorized expenses (*Kitchen & Foodstuffs*, *Utilities (Yaka/Water)*, *Academics & UNEB*, *Transport & Fuel*, *Petty Cash*) and non-fee income (*Uniforms*, *School Van*, *Admission Forms*, *Canteen/Hall Hire*).
* **No Silent Deletions:** Mistakes cannot be deleted; click **Reverse Entry** and enter a mandatory audit reason to post an offsetting reversal and restore the wallet balance.

### B. 3-Step Procurement & LPO Workflow
1. **Requisition:** Accountant or department head enters Supplier Name, Department, and itemized quantities/unit prices (`USh`), generating a sequential LPO (`LPO-2026-001`) with status `Pending Approval`.
2. **Director Approval:** Only the **Director** can click **Approve** or **Reject** (with an optional rejection note).
3. **Print LPO & Settle:** Once approved, print the official **A4 Local Purchase Order (LPO)** for the supplier, and click **Mark Delivered & Paid** upon delivery to deduct the chosen wallet and post the expense automatically.

### C. Uganda Statutory Payroll Engine
* Select the **Month** and **Term** to load all active staff salaries, adjust monthly **Allowances (`USh`)**, and auto-compute:
  * **Employee NSSF (`5%`)** and **Employer NSSF (`10%`)**
  * **URA Monthly PAYE** (resident progressive brackets: `0%` up to `235,000`; `10%` on `235,001–335,000`; `20%` on `335,001–410,000`; `30%` above `410,000`; plus `10%` surcharge above `10,000,000`)
* Once the Director clicks **Post & Mark Payroll Paid**, print individual **A4 Staff Payslips**.

---

## 6. Academics, CBC/UNEB Grading & Batch Report Cards (`/academics`)

1. **Subjects & Fee-Lock Setup:** Click **Auto-Load Ugandan Subjects** to populate Primary (`ENG, MTC, SCI, SST`) and Lower Secondary CBC (`ENG, MTC, PHY, CHE, BIO, HIS, GEO, ICT`) subjects, and set your **Minimum Fee Clearance %** (default `75%`) required to unlock report cards.
2. **Marks & CBC AOI Entry:**
   * **Primary (`P.1–P.7`):** Enter `BOT`, `MOT`, and `EOT` (`0–100`) for automatic `D1–F9` grading, best-4 aggregates, and **Division 1–U** computation.
   * **Lower Secondary CBC (`S.1–S.4`):** Enter **Activities of Integration (`AOI 1–3` on the `1.0–3.0` scale)** plus `EOT (0–100)` for automatic **Basic / Moderate / Outstanding** descriptors and **`20%` SBA + `80%` EOT** final grades (`A–E`).
   * **Upper Secondary (`S.5–S.6`):** Automatic UACE letter grades (`A–F`) and points (`0–6`).
3. **Batch A4 Report Cards:** Learners below the fee threshold are locked automatically (with a **Director Override** toggle when needed); click **Print Cleared Report Cards (A4)** for clean batch printing.

---

## 7. Store Inventory & Parent Magic-Link Portal (`/inventory`, `/parent/[token]`)

* **Store Inventory (`/inventory`):** Track bags of posho/beans, printing paper reams, and school uniforms. Record **Stock In** (deliveries) and **Stock Out** (kitchen/department issues) with automatic **Low-Stock Reorder Alerts**.
* **Zero-Download Parent Portal (`/parent/[token]`):** Generate a unique magic link for any learner and tap **Send on WhatsApp**. Parents open the link directly in their phone browser—with **no app installation or password**—to view live fee balances, recent attendance, and fee-cleared report cards.

---

## 8. 7-Day New School Onboarding Checklist

| Day | Implementation Milestone | Responsible |
| :--- | :--- | :--- |
| **Day 1** | Create school profile, set active term, and configure staff roles (`Director`, `Bursar`, `DOS`, `Teachers`). | Daniel / School Admin |
| **Day 2–3** | Import student roster via CSV, verify Day/Boarding sections, and publish Term Fee Structures. | Bursar |
| **Day 4–5** | Reconcile opening balances across Cash/Bank/MoMo wallets, upload SchoolPay history, and seed store stock. | Accountant / Bursar |
| **Day 6** | Load Primary/CBC subjects, configure report card fee-lock threshold, and test sample marks. | DOS / Headteacher |
| **Day 7** | Conduct 60-minute hands-on staff training, send first Parent WhatsApp Magic Links, and go live. | Daniel NUWAMANYA |
