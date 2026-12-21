import React, { useState } from "react";
import { formatMoney } from "../domain/money";
import { AuditLogEntry, Payment, RefundReason } from "../domain/types";
import { RefundDialog } from "./RefundDialog";

interface PaymentDetailProps {
  payment: Payment;
  auditEntries: AuditLogEntry[];
  onClose: () => void;
  onIssueRefund: (params: {
    amountMinor: number;
    reason: RefundReason;
    idempotencyKey: string;
  }) => Promise<void>;
}

export const PaymentDetail: React.FC<PaymentDetailProps> = ({
  payment,
  auditEntries,
  onClose,
  onIssueRefund,
}) => {
  const [refundOpen, setRefundOpen] = useState(false);
  const canRefund = payment.refundedMinor < payment.amountMinor;

  return (
    <aside className="detail-drawer" aria-label="Payment detail">
      <div className="drawer-top">
        <div>
          <div className="eyebrow">PAYMENT</div>
          <div className="drawer-amount-row">
            <span className="drawer-amount">
              {formatMoney(payment.amountMinor, payment.currency)}
            </span>
            <span className="drawer-currency">{payment.currency}</span>
          </div>
          <span className={`status-pill status-${payment.status.toLowerCase().replace(" ", "-")}`}>
            {payment.status}
          </span>
        </div>
        <button className="icon-close" onClick={onClose} aria-label="Close drawer">
          ×
        </button>
      </div>

      <div className="drawer-actions">
        <button
          type="button"
          className="btn-chip"
          onClick={() => navigator.clipboard?.writeText(payment.id)}
        >
          Copy ID
        </button>
        <button type="button" className="btn-chip">
          Send receipt
        </button>
        {canRefund && (
          <button
            type="button"
            className="btn-refund"
            onClick={() => setRefundOpen(true)}
          >
            ↩ Issue refund
          </button>
        )}
      </div>

      <section className="drawer-section">
        <div className="eyebrow">CUSTOMER</div>
        <div className="kv-row">
          <span>Name</span>
          <strong>{payment.customerName}</strong>
        </div>
        <div className="kv-row">
          <span>Email</span>
          <span>{payment.customerEmail}</span>
        </div>
      </section>

      <section className="drawer-section">
        <div className="eyebrow">PAYMENT METHOD</div>
        <div className="kv-row">
          <span>Type</span>
          <span>{payment.cardBrand}</span>
        </div>
        <div className="kv-row">
          <span>Last 4</span>
          <span>···· {payment.cardLast4}</span>
        </div>
        <div className="kv-row">
          <span>Description</span>
          <span>{payment.description}</span>
        </div>
      </section>

      <section className="drawer-section">
        <div className="eyebrow">RISK EVALUATION</div>
        <div className="kv-row">
          <span>Outcome</span>
          <span>{payment.riskOutcome}</span>
        </div>
        <div className="kv-row">
          <span>Score</span>
          <strong>{payment.riskScore} / 100</strong>
        </div>
        <div className="kv-row">
          <span>3D Secure</span>
          <span>{payment.threeDSecure}</span>
        </div>
      </section>

      <section className="drawer-section">
        <div className="eyebrow">TIMELINE</div>
        <div className="timeline-item">
          <span className="timeline-dot" />
          <div>
            <div>Payment authorized</div>
            <div className="muted">{payment.authorizedAt}</div>
          </div>
        </div>
        <div className="timeline-item">
          <span className="timeline-dot active" />
          <div>
            <div>Payment captured</div>
            <div className="muted">{payment.capturedAt}</div>
          </div>
        </div>
        <div className="payment-id-footer">{payment.id}</div>
      </section>

      <section className="drawer-section">
        <div className="eyebrow">COMPLIANCE AUDIT TRAIL ({auditEntries.length})</div>
        {auditEntries.length === 0 ? (
          <div className="muted">
            No structured audit records emitted for this payment yet.
          </div>
        ) : (
          auditEntries.map((entry) => (
            <div key={entry.id} className="audit-card">
              <div>
                <strong>{entry.action}</strong> ·{" "}
                {formatMoney(entry.refundAmountMinor, entry.currency)} ({entry.reason})
              </div>
              <div className="muted">
                Actor: {entry.actorEmail} · Hash: {entry.entryHash.slice(0, 18)}…
              </div>
            </div>
          ))
        )}
      </section>

      <RefundDialog
        open={refundOpen}
        payment={payment}
        onClose={() => setRefundOpen(false)}
        onIssueRefund={onIssueRefund}
      />
    </aside>
  );
};
