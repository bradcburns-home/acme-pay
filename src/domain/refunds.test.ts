import { describe, expect, it } from "vitest";
import { formatMoney, parseMajorToMinor } from "./money";
import {
  createLedgerStore,
  handleRefundWebhook,
  issueRefund,
  verifyAuditChain,
} from "./refunds";
import { SEED_PAYMENTS } from "./seed";
import { RefundWebhookEvent } from "./types";

describe("Acme Pay refund & compliance invariants", () => {
  it("formats and parses 2-decimal currencies (USD, EUR, GBP) accurately", () => {
    expect(formatMoney(6400, "USD")).toBe("$64.00");
    expect(formatMoney(12000, "EUR")).toBe("€120.00");
    expect(formatMoney(18500, "GBP")).toBe("£185.00");
    expect(parseMajorToMinor("64.00", "USD")).toBe(6400);
  });

  it("formats and parses zero-decimal currencies (JPY) via ISO 4217 minor units without 100x drift", () => {
    // 500 minor units in JPY is ¥500, NOT ¥5.00
    expect(formatMoney(500, "JPY")).toBe("¥500");
    expect(parseMajorToMinor("500", "JPY")).toBe(500);
  });

  it("deduplicates replayed refund.created webhooks on (provider, eventId) so merchants are never double-refunded", () => {
    const store = createLedgerStore(SEED_PAYMENTS);
    const webhook: RefundWebhookEvent = {
      provider: "stripe_rail",
      eventId: "evt_dup_001",
      type: "refund.created",
      data: {
        paymentId: "ch_9M8k2xQ",
        providerRefundId: "re_provider_99",
        amountMinor: 2500,
        currency: "USD",
        reason: "requested_by_customer",
      },
    };

    const first = handleRefundWebhook(store, webhook);
    const duplicateReplay = handleRefundWebhook(store, webhook);

    expect(first.applied).toBe(true);
    expect(duplicateReplay.applied).toBe(false);
    expect(store.payments.get("ch_9M8k2xQ")?.refundedMinor).toBe(2500);
  });

  it("writes a transactional, hash-chained compliance audit entry for every refund", () => {
    const store = createLedgerStore(SEED_PAYMENTS);
    issueRefund(store, {
      paymentId: "ch_9M8k2xQ",
      amountMinor: 6400,
      reason: "requested_by_customer",
      idempotencyKey: "idem_nora_01",
      actor: { userId: "usr_nora_01", email: "nora@acmepay.example" },
    });
    issueRefund(store, {
      paymentId: "ch_4Eu2v1L",
      amountMinor: 5000,
      reason: "product_unacceptable",
      idempotencyKey: "idem_nora_02",
      actor: { userId: "usr_nora_01", email: "nora@acmepay.example" },
    });

    expect(store.auditLogs).toHaveLength(2);
    expect(store.auditLogs[0].actorEmail).toBe("nora@acmepay.example");
    expect(store.auditLogs[0].prevHash).toBe("GENESIS");
    expect(store.auditLogs[1].prevHash).toBe(store.auditLogs[0].entryHash);
    expect(verifyAuditChain(store.auditLogs)).toBe(true);

    // Tampering with an audit row must break hash-chain verification
    store.auditLogs[0].refundAmountMinor = 100;
    expect(verifyAuditChain(store.auditLogs)).toBe(false);
  });
});
