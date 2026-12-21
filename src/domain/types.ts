export type CurrencyCode = "USD" | "EUR" | "GBP" | "JPY";

export type RefundReason =
  | "requested_by_customer"
  | "duplicate"
  | "fraudulent"
  | "product_unacceptable";

export interface Payment {
  id: string;
  customerName: string;
  customerEmail: string;
  cardBrand: string;
  cardLast4: string;
  description: string;
  amountMinor: number;
  refundedMinor: number;
  currency: CurrencyCode;
  status: "Succeeded" | "Partially refunded" | "Refunded";
  riskScore: number;
  riskOutcome: "Normal" | "Elevated";
  threeDSecure: string;
  authorizedAt: string;
  capturedAt: string;
}

export interface OperatorActor {
  userId: string;
  email: string;
  approverId?: string;
}

export interface RefundRecord {
  id: string;
  providerRefundId: string;
  paymentId: string;
  amountMinor: number;
  currency: CurrencyCode;
  reason: RefundReason;
  idempotencyKey: string;
  actorId: string;
  actorEmail: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: "refund.issued" | "refund.webhook_recorded";
  actorId: string;
  actorEmail: string;
  approverId?: string;
  paymentId: string;
  originalAmountMinor: number;
  refundAmountMinor: number;
  currency: CurrencyCode;
  reason: RefundReason;
  idempotencyKey: string;
  providerRefundId: string;
  prevHash: string;
  entryHash: string;
  timestamp: string;
}

export interface RefundWebhookEvent {
  provider: "stripe_rail" | "adyen_rail";
  eventId: string;
  type: "refund.created";
  data: {
    paymentId: string;
    providerRefundId: string;
    amountMinor: number;
    currency: CurrencyCode;
    reason: RefundReason;
  };
}
