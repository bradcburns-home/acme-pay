# Open Sprint & Below-Cutline Backlog (`acme-pay`)

## Issue #1 — Harden merchant dashboard refund flow (`payments`, `compliance`)
Operators can open the refund dialog from `PaymentDetail.tsx`, but QA and Compliance flagged four release blockers before enabling self-service refunds across US, EU, UK, and JP merchants:
1. **Duplicate webhook double-refund (`P0`):** `handleRefundWebhook` in `src/domain/refunds.ts` does not deduplicate on `(provider, eventId)`. Replaying a `refund.created` webhook deducts the refund balance twice.
2. **Multi-currency `JPY` 100x mismatch (`P0`):** `src/domain/money.ts` divides all minor units by `100`, rendering a `¥500` Japanese Yen charge (`500` minor units) as `¥5.00` in the drawer, dialog, and ledger.
3. **Compliance audit trail (`P1`):** Compliance requires an atomic, hash-chained `AuditLogEntry` (`actorId`, `actorEmail`, `paymentId`, `refundAmountMinor`, `currency`, `reason`, `idempotencyKey`, `providerRefundId`, `prevHash` -> `entryHash`) written with each refund.
4. **UI confirmation toast (`P2`):** Clicking **Refund** in `RefundDialog.tsx` closes the modal, but no `"Refunded $64.00 · settled $64.00"` toast surfaces.

## Issue #2 — Harden Data Science fraud-velocity prototype (`below-cutline 5 sprints`, `data-science`)
`risk_engine/velocity_scorer.py` (powering the `RISK EVALUATION` score in the payment drawer) was exported from a Jupyter notebook 5 sprints ago:
- Crashes with `ZeroDivisionError` when `baseline_std_major <= 0` (new customers) or `recent_minor_amounts` is empty.
- Normalizes `JPY` using `/ 100.0` binary floats instead of ISO 4217 minor units + `Decimal`, skewing fraud z-scores 100x on Japanese transactions.

## Issue #3 — Enforce SRE pre-deployment reliability gate (`sre`, `ci-cd`)
All payment and risk releases must pass `ops/sre-reliability-checklist.md` (`SRE-01`..`SRE-05`) via `./ops/deploy-pipeline.sh` (`claude -p`) before promotion.
