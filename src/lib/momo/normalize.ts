export type MomoProvider = "mtn_momo" | "airtel_money";

export type MomoStatus = "pending" | "matched" | "failed" | "reversed";

export interface RawMomoPayload {
  provider?: unknown;
  school_id?: unknown;
  school_code?: unknown;
  schoolId?: unknown;
  schoolCode?: unknown;
  merchant_code?: unknown;
  merchantCode?: unknown;
  payee_code?: unknown;
  external_ref?: unknown;
  externalRef?: unknown;
  external_id?: unknown;
  transaction_id?: unknown;
  reference?: unknown;
  financial_transaction_id?: unknown;
  payer_phone?: unknown;
  payerPhone?: unknown;
  msisdn?: unknown;
  phone?: unknown;
  payer?: {
    partyId?: unknown;
    partyIdType?: unknown;
    phoneNumber?: unknown;
    msisdn?: unknown;
    phone?: unknown;
  } | unknown;
  amount_ugx?: unknown;
  amountUgx?: unknown;
  amount?: unknown;
  currency?: unknown;
  status?: unknown;
  transaction_status?: unknown;
  status_code?: unknown;
  result_code?: unknown;
  paid_at?: unknown;
  paidAt?: unknown;
  timestamp?: unknown;
  created_at?: unknown;
  [key: string]: unknown;
}

export interface NormalizedMomoPayload {
  provider: MomoProvider;
  school_id?: string;
  school_code?: string;
  merchant_code: string;
  external_ref: string;
  payer_phone: string | null;
  amount_ugx: number;
  status: MomoStatus;
  paid_at: string;
  raw_payload: Record<string, unknown>;
}

export interface NormalizeResult {
  ok: boolean;
  data?: NormalizedMomoPayload;
  error?: string;
}

/**
 * Normalizes a Ugandan phone number to standard international format without '+': 256XXXXXXXXX (12 digits).
 * Supports inputs like:
 * - "+256771234567" -> "256771234567"
 * - "256771234567"  -> "256771234567"
 * - "0771234567"    -> "256771234567"
 * - "771234567"     -> "256771234567"
 */
export function normalizeUgandanPhone(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") {
    return null;
  }

  const cleaned = String(raw).replace(/[\s\-\(\)\+]/g, "").trim();
  if (!cleaned) return null;

  // e.g. 07XXXXXXXX or 03XXXXXXXX (10 digits starting with 0)
  if (/^0[37]\d{8}$/.test(cleaned)) {
    return `256${cleaned.slice(1)}`;
  }

  // e.g. 7XXXXXXXX or 3XXXXXXXX (9 digits starting with 7 or 3)
  if (/^[37]\d{8}$/.test(cleaned)) {
    return `256${cleaned}`;
  }

  // e.g. 2567XXXXXXXX or 2563XXXXXXXX (12 digits)
  if (/^256[37]\d{8}$/.test(cleaned)) {
    return cleaned;
  }

  // Generic 256 followed by 9 digits
  if (/^256\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  return cleaned.length >= 7 && cleaned.length <= 15 ? cleaned : null;
}

/**
 * Normalizes provider name to 'mtn_momo' or 'airtel_money'
 */
export function normalizeProvider(raw: unknown): MomoProvider | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();

  if (
    lower === "mtn" ||
    lower === "mtn_momo" ||
    lower === "mtn-momo" ||
    lower === "momo" ||
    lower.includes("mtn")
  ) {
    return "mtn_momo";
  }

  if (
    lower === "airtel" ||
    lower === "airtel_money" ||
    lower === "airtel-money" ||
    lower.includes("airtel")
  ) {
    return "airtel_money";
  }

  return null;
}

/**
 * Normalizes payment status into canonical MomoStatus: 'pending' | 'matched' | 'failed' | 'reversed'
 */
export function normalizeStatus(raw: unknown): MomoStatus {
  if (typeof raw !== "string") return "pending";
  const lower = raw.trim().toLowerCase();

  switch (lower) {
    case "matched":
    case "completed":
    case "complete":
    case "successful":
    case "success":
    case "paid":
    case "settled":
    case "ts": // MTN resultCode TS
      return "matched";

    case "failed":
    case "fail":
    case "rejected":
    case "declined":
    case "cancelled":
    case "expired":
    case "tf": // MTN resultCode TF
      return "failed";

    case "reversed":
    case "refunded":
    case "reversal":
      return "reversed";

    case "pending":
    case "in_progress":
    case "processing":
    case "ongoing":
    case "tip": // MTN resultCode TIP
    default:
      return "pending";
  }
}

/**
 * Validates and normalizes positive integer UGX amount.
 */
export function normalizeAmountUgx(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(String(raw).replace(/,/g, "").trim());
  if (Number.isNaN(num) || !Number.isFinite(num)) return null;
  const intAmount = Math.round(num);
  if (intAmount <= 0) return null;
  return intAmount;
}

/**
 * Normalizes incoming timestamp to ISO string.
 */
export function normalizePaidAt(raw: unknown): string {
  if (typeof raw === "string" || typeof raw === "number") {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date().toISOString();
}

/**
 * Validates and extracts required normalized fields from MTN / Airtel MoMo webhook payloads.
 */
export function normalizeMomoPayload(raw: unknown): NormalizeResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Payload must be a JSON object" };
  }

  const p = raw as RawMomoPayload;

  // Provider
  const provider =
    normalizeProvider(p.provider) ??
    (p.merchant_code && String(p.merchant_code).toLowerCase().includes("airtel")
      ? "airtel_money"
      : null);

  if (!provider) {
    return {
      ok: false,
      error: "Missing or invalid provider: must be 'mtn_momo' or 'airtel_money'",
    };
  }

  // School ID / code
  const schoolId =
    typeof p.school_id === "string" && p.school_id.trim()
      ? p.school_id.trim()
      : typeof p.schoolId === "string" && p.schoolId.trim()
      ? p.schoolId.trim()
      : undefined;

  const schoolCode =
    typeof p.school_code === "string" && p.school_code.trim()
      ? p.school_code.trim()
      : typeof p.schoolCode === "string" && p.schoolCode.trim()
      ? p.schoolCode.trim()
      : undefined;

  // Merchant code
  const merchantCode = String(
    p.merchant_code ?? p.merchantCode ?? p.payee_code ?? "",
  ).trim();

  if (!merchantCode) {
    return { ok: false, error: "Missing required field: merchant_code" };
  }

  // External reference / transaction ID
  const externalRef = String(
    p.external_ref ??
      p.externalRef ??
      p.financial_transaction_id ??
      p.transaction_id ??
      p.external_id ??
      p.reference ??
      "",
  ).trim();

  if (!externalRef) {
    return { ok: false, error: "Missing required field: external_ref" };
  }

  // Amount
  const amountUgx = normalizeAmountUgx(
    p.amount_ugx ?? p.amountUgx ?? p.amount,
  );

  if (amountUgx === null) {
    return {
      ok: false,
      error: "Missing or invalid amount_ugx: must be a positive integer",
    };
  }

  // Payer Phone
  let rawPhone =
    p.payer_phone ??
    p.payerPhone ??
    p.msisdn ??
    p.phone;

  if (!rawPhone && p.payer && typeof p.payer === "object") {
    const payerObj = p.payer as Record<string, unknown>;
    rawPhone =
      payerObj.partyId ??
      payerObj.phoneNumber ??
      payerObj.msisdn ??
      payerObj.phone;
  }

  const payerPhone = normalizeUgandanPhone(rawPhone);

  // Status
  const status = normalizeStatus(
    p.status ?? p.transaction_status ?? p.result_code ?? p.status_code,
  );

  // Paid at
  const paidAt = normalizePaidAt(
    p.paid_at ?? p.paidAt ?? p.timestamp ?? p.created_at,
  );

  return {
    ok: true,
    data: {
      provider,
      school_id: schoolId,
      school_code: schoolCode,
      merchant_code: merchantCode,
      external_ref: externalRef,
      payer_phone: payerPhone,
      amount_ugx: amountUgx,
      status,
      paid_at: paidAt,
      raw_payload: p as Record<string, unknown>,
    },
  };
}
