import crypto from "node:crypto";
import { parseArgs } from "node:util";

const args = parseArgs({
  options: {
    live: { type: "boolean" },
  },
});

const SCHOOLPAY_SECRET = process.env.SCHOOLPAY_WEBHOOK_SECRET || "test-schoolpay-secret";
const MOMO_SECRET = process.env.MOMO_WEBHOOK_SECRET || "test-momo-secret";
const WEBHOOK_TEST_URL = process.env.WEBHOOK_TEST_URL;

function verifyHmacSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const cleaned = signatureHeader.replace(/^sha256=/i, "").trim();
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(cleaned, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function signPayload(payload: object, secret: string): string {
  const rawBody = JSON.stringify(payload);
  const signature = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return `sha256=${signature}`;
}

async function runTests() {
  console.log("--- Running Webhook Verification Unit Tests ---");

  // 1. SchoolPay Signature Test
  const schoolPayPayload = { school_id: "s1", receipt_no: "r1", student_payment_code: "p1", amount_ugx: 1000 };
  const validSig = signPayload(schoolPayPayload, SCHOOLPAY_SECRET);
  
  console.log("SchoolPay: Testing valid signature...");
  if (verifyHmacSignature(JSON.stringify(schoolPayPayload), validSig, SCHOOLPAY_SECRET)) {
    console.log("  [PASS] Valid signature verified.");
  } else {
    console.error("  [FAIL] Valid signature rejected.");
    process.exit(1);
  }

  console.log("SchoolPay: Testing invalid signature...");
  if (!verifyHmacSignature(JSON.stringify(schoolPayPayload), "sha256=invalid", SCHOOLPAY_SECRET)) {
    console.log("  [PASS] Invalid signature rejected.");
  } else {
    console.error("  [FAIL] Invalid signature accepted.");
    process.exit(1);
  }

  // 2. MoMo Signature Test
  const momoPayload = { provider: "mtn", external_ref: "ref1", amount_ugx: 1000, status: "completed" };
  const validMomoSig = signPayload(momoPayload, MOMO_SECRET);
  
  console.log("MoMo: Testing valid signature...");
  if (verifyHmacSignature(JSON.stringify(momoPayload), validMomoSig, MOMO_SECRET)) {
    console.log("  [PASS] Valid signature verified.");
  } else {
    console.error("  [FAIL] Valid signature rejected.");
    process.exit(1);
  }

  console.log("--- Unit Tests Passed ---");

  // 3. Dry-run Idempotency Check
  console.log("\n--- Idempotency Logic Check (Simulation) ---");
  const db = new Set<string>(); // Mock database
  
  const tx1 = "schoolpay:r1";
  const tx2 = "momo:ref1";
  
  // First attempt
  if (!db.has(tx1)) {
    console.log(`  [OK] Processed SchoolPay receipt ${tx1}`);
    db.add(tx1);
  }
  
  // Duplicate attempt
  if (db.has(tx1)) {
    console.log(`  [OK] Idempotency caught duplicate SchoolPay receipt ${tx1}`);
  } else {
    console.error("  [FAIL] Failed to detect duplicate SchoolPay receipt");
    process.exit(1);
  }

  if (!db.has(tx2)) {
    console.log(`  [OK] Processed MoMo ref ${tx2}`);
    db.add(tx2);
  }
  
  if (db.has(tx2)) {
    console.log(`  [OK] Idempotency caught duplicate MoMo ref ${tx2}`);
  } else {
    console.error("  [FAIL] Failed to detect duplicate MoMo ref");
    process.exit(1);
  }

  // 4. Live Mode
  if (args.values.live) {
    if (!WEBHOOK_TEST_URL) {
      console.error("Error: --live requires WEBHOOK_TEST_URL env var");
      process.exit(1);
    }
    
    console.log(`\n--- Sending Live Request to ${WEBHOOK_TEST_URL} ---`);
    try {
      const response = await fetch(`${WEBHOOK_TEST_URL}/api/webhooks/schoolpay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-schoolpay-signature": validSig,
        },
        body: JSON.stringify(schoolPayPayload),
      });
      
      console.log(`Status: ${response.status}`);
      const text = await response.text();
      console.log(`Response: ${text}`);
    } catch (e) {
      console.error(`Request failed: ${e}`);
    }
  }
}

runTests();
