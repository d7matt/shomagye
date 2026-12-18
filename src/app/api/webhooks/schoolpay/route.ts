import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface SchoolpayWebhookPayload {
  school_id?: string;
  schoolpay_receipt_no?: string;
  receipt_no?: string;
  receipt?: string;
  student_payment_code?: string;
  payment_code?: string;
  admission_no?: string;
  amount_ugx?: number | string;
  amount?: number | string;
  payment_channel?: string;
  channel?: string;
  paid_at?: string;
}

function verifyHmacSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const cleaned = signatureHeader.replace(/^sha256=/i, "").trim();
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(cleaned, "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(req: Request) {
  const secret = process.env.SCHOOLPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "SCHOOLPAY_WEBHOOK_SECRET is not configured." },
      { status: 500 },
    );
  }

  const rawBody = await req.text();
  const signature =
    req.headers.get("x-schoolpay-signature") ??
    req.headers.get("x-webhook-signature") ??
    req.headers.get("x-signature");

  if (!verifyHmacSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: SchoolpayWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as SchoolpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const schoolId = payload.school_id?.trim();
  const receiptNo = (
    payload.schoolpay_receipt_no ??
    payload.receipt_no ??
    payload.receipt ??
    ""
  ).trim();
  const studentPaymentCode = (
    payload.student_payment_code ??
    payload.payment_code ??
    payload.admission_no ??
    ""
  ).trim();
  const amountRaw = Number(payload.amount_ugx ?? payload.amount);

  if (!schoolId || !receiptNo || !studentPaymentCode || !Number.isInteger(amountRaw) || amountRaw <= 0) {
    return NextResponse.json(
      { error: "Missing or invalid required fields (school_id, receipt_no, student_payment_code, amount_ugx)." },
      { status: 400 },
    );
  }

  const paidAtDate = payload.paid_at ? new Date(payload.paid_at) : new Date();
  if (Number.isNaN(paidAtDate.getTime())) {
    return NextResponse.json({ error: "Invalid paid_at timestamp." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: student } = await admin
    .from("students")
    .select("id")
    .eq("school_id", schoolId)
    .eq("admission_no", studentPaymentCode)
    .maybeSingle();

  const studentId = (student as { id: string } | null)?.id ?? null;
  const reconciliationStatus = studentId ? "matched" : "unmatched";

  const { data: batch, error: batchError } = await admin
    .from("schoolpay_import_batches")
    .insert({
      school_id: schoolId,
      source: "webhook",
      total_rows: 1,
      matched_rows: studentId ? 1 : 0,
      unmatched_rows: studentId ? 0 : 1,
    })
    .select("id")
    .single();

  if (batchError) {
    return NextResponse.json({ error: batchError.message }, { status: 500 });
  }

  const batchId = (batch as { id: string }).id;

  const { data: tx, error: txError } = await admin
    .from("schoolpay_transactions")
    .upsert(
      {
        school_id: schoolId,
        batch_id: batchId,
        schoolpay_receipt_no: receiptNo,
        student_payment_code: studentPaymentCode,
        student_id: studentId,
        amount_ugx: amountRaw,
        payment_channel: payload.payment_channel ?? payload.channel ?? null,
        paid_at: paidAtDate.toISOString(),
        reconciliation_status: reconciliationStatus,
        raw_payload: payload as Record<string, unknown>,
      },
      { onConflict: "school_id,schoolpay_receipt_no" },
    )
    .select("id, reconciliation_status")
    .single();

  if (txError) {
    return NextResponse.json({ error: txError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, transaction: tx }, { status: 200 });
}
