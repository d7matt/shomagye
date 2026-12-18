import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeMomoPayload } from "@/lib/momo/normalize";

function verifyHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const cleaned = signatureHeader.replace(/^sha256=/i, "").trim();

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(cleaned, "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(req: Request) {
  const secret = process.env.MOMO_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "MOMO_WEBHOOK_SECRET is not configured." },
      { status: 500 },
    );
  }

  const rawBody = await req.text();
  const signature =
    req.headers.get("x-momo-signature") ??
    req.headers.get("x-webhook-signature") ??
    req.headers.get("x-signature");

  if (!signature || !verifyHmacSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: "Invalid or missing webhook signature." },
      { status: 401 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const norm = normalizeMomoPayload(parsedJson);
  if (!norm.ok || !norm.data) {
    return NextResponse.json(
      { error: norm.error ?? "Failed to normalize Momo payload." },
      { status: 400 },
    );
  }

  const payload = norm.data;
  const admin = createAdminClient();

  // Resolve school_id: either direct UUID or from school_code / merchant_code
  let schoolId: string | null = payload.school_id ?? null;

  if (!schoolId && payload.school_code) {
    const { data: school } = await admin
      .from("schools")
      .select("id")
      .eq("code", payload.school_code)
      .maybeSingle();

    if (school) {
      schoolId = (school as { id: string }).id;
    }
  }

  if (!schoolId) {
    return NextResponse.json(
      { error: "Could not resolve school_id for transaction." },
      { status: 400 },
    );
  }

  // Check if an existing transaction is already recorded to protect ledger_entry_id & student_id
  const { data: existingTx } = await admin
    .from("momo_transactions")
    .select("id, student_id, ledger_entry_id, status")
    .eq("school_id", schoolId)
    .eq("provider", payload.provider)
    .eq("external_ref", payload.external_ref)
    .maybeSingle();

  const prev = existingTx as {
    id: string;
    student_id: string | null;
    ledger_entry_id: string | null;
    status: string;
  } | null;

  let studentId = prev?.student_id ?? null;

  // If student is not yet linked, attempt matching via phone or reference
  if (!studentId) {
    // 1. Try admission_no matching external_ref or payload reference
    const refCode = payload.external_ref.trim();
    const { data: studentByRef } = await admin
      .from("students")
      .select("id")
      .eq("school_id", schoolId)
      .eq("admission_no", refCode)
      .maybeSingle();

    if (studentByRef) {
      studentId = (studentByRef as { id: string }).id;
    } else if (payload.payer_phone) {
      // 2. Try matching via student's guardian profile phone
      const { data: guardianProfiles } = await admin
        .from("profiles")
        .select("id")
        .eq("school_id", schoolId)
        .eq("phone", payload.payer_phone)
        .limit(1);

      if (guardianProfiles && guardianProfiles.length > 0) {
        const guardianId = (guardianProfiles[0] as { id: string }).id;
        const { data: studentByGuardian } = await admin
          .from("students")
          .select("id")
          .eq("school_id", schoolId)
          .eq("guardian_profile_id", guardianId)
          .limit(1);

        if (studentByGuardian && studentByGuardian.length > 0) {
          studentId = (studentByGuardian[0] as { id: string }).id;
        }
      }
    }
  }

  // Idempotent upsert into momo_transactions keyed on (school_id, provider, external_ref)
  const upsertRecord = {
    school_id: schoolId,
    student_id: studentId,
    provider: payload.provider,
    merchant_code: payload.merchant_code,
    external_ref: payload.external_ref,
    payer_phone: payload.payer_phone,
    amount_ugx: payload.amount_ugx,
    status: payload.status,
    raw_payload: payload.raw_payload,
    paid_at: payload.paid_at,
    ledger_entry_id: prev?.ledger_entry_id ?? null,
  };

  const { data: upsertedTx, error: upsertError } = await admin
    .from("momo_transactions")
    .upsert(upsertRecord, {
      onConflict: "school_id,provider,external_ref",
    })
    .select("id, school_id, provider, external_ref, status, student_id, ledger_entry_id")
    .single();

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, transaction: upsertedTx }, { status: 200 });
}
