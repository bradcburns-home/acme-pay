# CLAUDE.md — Acme Pay (`FinTechCo` Merchant & Payments Platform)

## Architecture Overview
- `src/domain/money.ts` — Multi-currency money formatting and minor-unit parsing (`USD`, `EUR`, `GBP`, `JPY`).
- `src/domain/refunds.ts` — Refund execution, provider `refund.created` webhook handler, and compliance audit ledger.
- `src/components/` — Merchant dashboard (`PaymentDetail.tsx`, `RefundDialog.tsx`, `Toast.tsx`).
- `risk_engine/velocity_scorer.py` — Data Science Python fraud-velocity & anomaly scorer powering the `RISK EVALUATION` drawer (`0–100` score).
- `ops/sre-reliability-checklist.md` & `ops/deploy-pipeline.sh` — SRE pre-deployment reliability gate (`SRE-01`..`SRE-05`) executed via headless `claude -p` in CI/CD.

## Commands (Single-Command Verification)
- TypeScript unit tests: `npm test`
- Typecheck & production bundle: `npm run build`
- Full SWE + Data Science suite: `npm run test:all`
- Full deployment pipeline (tests + headless SRE `claude -p` gate): `./ops/deploy-pipeline.sh`
- Local merchant dashboard: `npm run dev` (`http://localhost:5173`)

## Non-Negotiable Financial & Reliability Invariants
1. **ISO 4217 Minor Units (`SRE-05`):** Never use binary float arithmetic on money or hardcode 2 decimal places. Store integer minor units and format/parse via an ISO 4217 exponent table (`USD`/`EUR`/`GBP` = 2 decimals; `JPY` = 0 decimals, where `500` minor units is `¥500`, never `¥5.00`).
2. **Webhook Idempotency (`SRE-01`):** Provider webhooks (`refund.created`) deliver at-least-once. Deduplicate atomically on `(provider, eventId)` so retries cannot double-refund a payment.
3. **Transactional Hash-Chained Audit Trail (`SRE-03` / `SRE-04`):** Every refund MUST record an audit event in the same atomic operation containing `actorId`, `actorEmail`, `paymentId`, `refundAmountMinor`, `currency`, `reason`, `idempotencyKey`, `providerRefundId`, and `prevHash` -> `entryHash` tamper-evident chaining. Never log raw card numbers or unmasked account PANs.
4. **UI Verification:** Confirmation `<Toast />` in `RefundDialog.tsx` must stay mounted after dialog close and auto-dismiss cleanly.
