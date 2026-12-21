import React, { useEffect, useMemo, useState } from "react";
import { formatMoney, getCurrencyExponent, parseMajorToMinor } from "../domain/money";
import { Payment, RefundReason } from "../domain/types";
import { Toast } from "./Toast";

interface RefundDialogProps {
  open: boolean;
  payment: Payment;
  onClose: () => void;
  onIssueRefund: (params: {
    amountMinor: number;
    reason: RefundReason;
    idempotencyKey: string;
  }) => Promise<void>;
}

export const RefundDialog: React.FC<RefundDialogProps> = ({
  open,
  payment,
  onClose,
  onIssueRefund,
}) => {
  const remainingMinor = payment.amountMinor - payment.refundedMinor;
  const exp = getCurrencyExponent(payment.currency);
  const defaultInput =
    exp === 0
      ? String(remainingMinor)
      : (remainingMinor / 10 ** exp).toFixed(exp).replace(/\.00$/, "");

  const [amountInput, setAmountInput] = useState(defaultInput);
  const [reason, setReason] = useState<RefundReason>("requested_by_customer");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const idempotencyKey = useMemo(
    () => `rf_${payment.id}_${Date.now().toString(36)}`,
    [payment.id, open]
  );

  useEffect(() => {
    setAmountInput(defaultInput);
    setError(null);
  }, [defaultInput, open]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let amountMinor: number;
    try {
      amountMinor = parseMajorToMinor(amountInput, payment.currency);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid refund amount");
      return;
    }
    if (amountMinor > remainingMinor) {
      setError(
        `Amount exceeds remaining refundable balance (${formatMoney(
          remainingMinor,
          payment.currency
        )})`
      );
      return;
    }

    setSubmitting(true);
    onClose();
    await new Promise((resolve) => setTimeout(resolve, 600));
    await onIssueRefund({ amountMinor, reason, idempotencyKey });
    setSubmitting(false);
    setToast(
      `Refunded ${formatMoney(amountMinor, payment.currency)} · settled ${formatMoney(
        payment.amountMinor,
        payment.currency
      )}`
    );
  };

  return (
    <>
      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="refund-modal" onSubmit={handleSubmit}>
            <div className="modal-header">
              <div>
                <div className="eyebrow">ISSUE REFUND</div>
                <div className="modal-amount">
                  {formatMoney(remainingMinor, payment.currency)}
                </div>
              </div>
              <button
                type="button"
                className="icon-close"
                onClick={onClose}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <label className="field-label">
              REFUND AMOUNT ({payment.currency})
              <input
                className="field-input"
                type="text"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
              />
            </label>

            <label className="field-label">
              REASON
              <select
                className="field-input"
                value={reason}
                onChange={(e) => setReason(e.target.value as RefundReason)}
              >
                <option value="requested_by_customer">Requested by customer</option>
                <option value="duplicate">Duplicate charge</option>
                <option value="product_unacceptable">Product unacceptable</option>
                <option value="fraudulent">Suspected fraud</option>
              </select>
            </label>

            <div className="idem-hint">Idempotency-Key: {idempotencyKey}</div>
            {error && <div className="field-error">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-refund" disabled={submitting}>
                {submitting ? "Refunding…" : "↩ Refund"}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Lifted outside {open && ...} gate so toast survives dialog close + 4s auto-dismiss */}
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </>
  );
};
