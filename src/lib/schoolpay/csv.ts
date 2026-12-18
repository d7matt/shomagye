export interface SchoolpayCsvRow {
  rowNumber: number;
  schoolpayReceiptNo: string;
  studentPaymentCode: string;
  amountUgx: number;
  paymentChannel: string | null;
  paidAt: string;
  raw: Record<string, string>;
}

export interface SchoolpayCsvError {
  rowNumber: number;
  message: string;
}

export interface SchoolpayCsvParseResult {
  rows: SchoolpayCsvRow[];
  errors: SchoolpayCsvError[];
}

function parseCsvLines(input: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const text = input.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (char === "\r" && next === "\n") {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i++;
    } else if (char === "\n" || char === "\r") {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const candidate of candidates) {
    const idx = headers.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseSchoolpayCsv(csvText: string): SchoolpayCsvParseResult {
  const lines = parseCsvLines(csvText);
  if (lines.length < 2) {
    return {
      rows: [],
      errors: [{ rowNumber: 1, message: "CSV must include a header row and at least one data row." }],
    };
  }

  const rawHeaders = lines[0];
  const headers = rawHeaders.map(normalizeHeader);

  const receiptIdx = findColumnIndex(headers, [
    "schoolpay_receipt_no",
    "receipt_no",
    "receipt",
    "receipt_number",
    "tx_ref",
  ]);
  const codeIdx = findColumnIndex(headers, [
    "student_payment_code",
    "payment_code",
    "code",
    "student_code",
    "admission_no",
  ]);
  const amountIdx = findColumnIndex(headers, [
    "amount_ugx",
    "amount",
    "paid_amount",
    "ugx",
  ]);
  const channelIdx = findColumnIndex(headers, [
    "payment_channel",
    "channel",
    "method",
    "payment_method",
  ]);
  const paidAtIdx = findColumnIndex(headers, [
    "paid_at",
    "payment_date",
    "date",
    "transaction_date",
    "timestamp",
  ]);

  const errors: SchoolpayCsvError[] = [];
  if (receiptIdx === -1) {
    errors.push({ rowNumber: 1, message: "Missing required receipt column (e.g. receipt_no, receipt)." });
  }
  if (codeIdx === -1) {
    errors.push({ rowNumber: 1, message: "Missing required student payment code column (e.g. student_payment_code, payment_code)." });
  }
  if (amountIdx === -1) {
    errors.push({ rowNumber: 1, message: "Missing required amount column (e.g. amount_ugx, amount)." });
  }
  if (errors.length > 0) {
    return { rows: [], errors };
  }

  const rows: SchoolpayCsvRow[] = [];
  const seenReceipts = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const rowNumber = i + 1;

    const receiptNo = (line[receiptIdx] ?? "").trim();
    const studentCode = (line[codeIdx] ?? "").trim();
    const amountRaw = (line[amountIdx] ?? "").replace(/,/g, "").trim();
    const channelRaw = channelIdx !== -1 ? (line[channelIdx] ?? "").trim() : "";
    const paidAtRaw = paidAtIdx !== -1 ? (line[paidAtIdx] ?? "").trim() : "";

    if (!receiptNo) {
      errors.push({ rowNumber, message: "Missing receipt number." });
      continue;
    }

    if (seenReceipts.has(receiptNo)) {
      errors.push({ rowNumber, message: `Duplicate receipt number in batch: ${receiptNo}` });
      continue;
    }
    seenReceipts.add(receiptNo);

    if (!studentCode) {
      errors.push({ rowNumber, message: `Missing student payment code for receipt ${receiptNo}.` });
      continue;
    }

    const parsedAmount = Number(amountRaw);
    if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      errors.push({
        rowNumber,
        message: `Invalid UGX amount "${amountRaw}" for receipt ${receiptNo}; must be a positive integer.`,
      });
      continue;
    }

    let paidAtIso = new Date().toISOString();
    if (paidAtRaw) {
      const parsedDate = new Date(paidAtRaw);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.push({ rowNumber, message: `Invalid paid_at date "${paidAtRaw}" for receipt ${receiptNo}.` });
        continue;
      }
      paidAtIso = parsedDate.toISOString();
    }

    const raw: Record<string, string> = {};
    for (let col = 0; col < rawHeaders.length; col++) {
      raw[rawHeaders[col]] = line[col] ?? "";
    }

    rows.push({
      rowNumber,
      schoolpayReceiptNo: receiptNo,
      studentPaymentCode: studentCode,
      amountUgx: parsedAmount,
      paymentChannel: channelRaw || null,
      paidAt: paidAtIso,
      raw,
    });
  }

  return { rows, errors };
}
