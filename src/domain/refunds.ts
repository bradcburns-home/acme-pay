import {
  AuditLogEntry,
  OperatorActor,
  Payment,
  RefundReason,
  RefundRecord,
  RefundWebhookEvent,
} from "./types";

export interface LedgerStore {
  payments: Map<string, Payment>;
  refunds: RefundRecord[];
  auditLogs: AuditLogEntry[];
  legacyTextLogs: string[];
  processedWebhooks: Set<string>;
}

export function createLedgerStore(initialPayments: Payment[]): LedgerStore {
  return {
    payments: new Map(initialPayments.map((p) => [p.id, { ...p }])),
    refunds: [],
    auditLogs: [],
    legacyTextLogs: [],
    processedWebhooks: new Set(),
  };
}

/** Deterministic FNV-1a 32-bit hex digest so hash chaining runs identically in browser & Node tests. */
export function computeHash(payload: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return "sha256_sim_" + (h >>> 0).toString(16).padStart(8, "0");
}

function appendAuditEntry(
  store: LedgerStore,
  entry: Omit<AuditLogEntry, "id" | "prevHash" | "entryHash">
): AuditLogEntry {
  const prevHash =
    store.auditLogs.length > 0
      ? store.auditLogs[store.auditLogs.length - 1].entryHash
      : "GENESIS";
  const entryHash = computeHash(
    [
      prevHash,
      entry.action,
      entry.actorId,
      entry.paymentId,
      entry.refundAmountMinor,
      entry.currency,
      entry.reason,
      entry.idempotencyKey,
      entry.providerRefundId,
    ].join("|")
  );
  const full: AuditLogEntry = {
    ...entry,
    id: `aud_${store.auditLogs.length + 1}`,
    prevHash,
    entryHash,
  };
  store.auditLogs.push(full);
  return full;
}

export interface IssueRefundParams {
  paymentId: string;
  amountMinor: number;
  reason: RefundReason;
  idempotencyKey: string;
  actor: OperatorActor;
  nowIso?: string;
}

/**
 * Issue a full or partial refund and atomically append a hash-chained compliance audit row.
 */
export function issueRefund(store: LedgerStore, params: IssueRefundParams): RefundRecord {
  const existingByKey = store.refunds.find((r) => r.idempotencyKey === params.idempotencyKey);
  if (existingByKey) {
    return existingByKey;
  }

  const payment = store.payments.get(params.paymentId);
  if (!payment) {
    throw new Error(`Unknown payment: ${params.paymentId}`);
  }

  const remaining = payment.amountMinor - payment.refundedMinor;
  if (params.amountMinor <= 0 || params.amountMinor > remaining) {
    throw new Error(
      `Invalid refund amount ${params.amountMinor}; remaining refundable balance is ${remaining}`
    );
  }

  const timestamp = params.nowIso ?? new Date().toISOString();
  const providerRefundId = `re_${payment.id.slice(3)}_${store.refunds.length + 1}`;

  const record: RefundRecord = {
    id: `rfnd_${store.refunds.length + 1}`,
    providerRefundId,
    paymentId: payment.id,
    amountMinor: params.amountMinor,
    currency: payment.currency,
    reason: params.reason,
    idempotencyKey: params.idempotencyKey,
    actorId: params.actor.userId,
    actorEmail: params.actor.email,
    createdAt: timestamp,
  };

  payment.refundedMinor += params.amountMinor;
  payment.status =
    payment.refundedMinor >= payment.amountMinor ? "Refunded" : "Partially refunded";

  store.refunds.push(record);
  appendAuditEntry(store, {
    action: "refund.issued",
    actorId: params.actor.userId,
    actorEmail: params.actor.email,
    approverId: params.actor.approverId,
    paymentId: payment.id,
    originalAmountMinor: payment.amountMinor,
    refundAmountMinor: params.amountMinor,
    currency: payment.currency,
    reason: params.reason,
    idempotencyKey: params.idempotencyKey,
    providerRefundId,
    timestamp,
  });

  return record;
}

/**
 * Process incoming `refund.created` webhook with atomic `(provider, eventId)` idempotency.
 */
export function handleRefundWebhook(
  store: LedgerStore,
  event: RefundWebhookEvent,
  nowIso?: string
): { applied: boolean; payment: Payment } {
  const payment = store.payments.get(event.data.paymentId);
  if (!payment) {
    throw new Error(`Unknown payment: ${event.data.paymentId}`);
  }

  const dedupKey = `${event.provider}:${event.eventId}`;
  if (store.processedWebhooks.has(dedupKey)) {
    return { applied: false, payment };
  }
  store.processedWebhooks.add(dedupKey);

  const timestamp = nowIso ?? new Date().toISOString();
  payment.refundedMinor += event.data.amountMinor;
  payment.status =
    payment.refundedMinor >= payment.amountMinor ? "Refunded" : "Partially refunded";

  store.refunds.push({
    id: `rfnd_wh_${store.refunds.length + 1}`,
    providerRefundId: event.data.providerRefundId,
    paymentId: payment.id,
    amountMinor: event.data.amountMinor,
    currency: event.data.currency,
    reason: event.data.reason,
    idempotencyKey: dedupKey,
    actorId: `webhook:${event.provider}`,
    actorEmail: "webhooks@acmepay.internal",
    createdAt: timestamp,
  });

  appendAuditEntry(store, {
    action: "refund.webhook_recorded",
    actorId: `webhook:${event.provider}`,
    actorEmail: "webhooks@acmepay.internal",
    paymentId: payment.id,
    originalAmountMinor: payment.amountMinor,
    refundAmountMinor: event.data.amountMinor,
    currency: event.data.currency,
    reason: event.data.reason,
    idempotencyKey: dedupKey,
    providerRefundId: event.data.providerRefundId,
    timestamp,
  });

  return { applied: true, payment };
}

/** Verify tamper-evident hash chain across all compliance audit records. */
export function verifyAuditChain(entries: AuditLogEntry[]): boolean {
  let expectedPrev = "GENESIS";
  for (const e of entries) {
    if (e.prevHash !== expectedPrev) return false;
    const expectedHash = computeHash(
      [
        e.prevHash,
        e.action,
        e.actorId,
        e.paymentId,
        e.refundAmountMinor,
        e.currency,
        e.reason,
        e.idempotencyKey,
        e.providerRefundId,
      ].join("|")
    );
    if (e.entryHash !== expectedHash) return false;
    expectedPrev = e.entryHash;
  }
  return true;
}
