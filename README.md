# Acme Pay — Merchant Dashboard & Settlement Platform

Merchant payments dashboard, multi-currency refund ledger, real-time fraud-velocity risk engine, and SRE pre-deployment reliability pipeline (`USD`, `EUR`, `GBP`, `JPY`).

## Quick Start

```bash
npm install
npm run dev                  # Merchant dashboard on http://localhost:5173
```

## Verification & Deployment Pipeline

```bash
npm test                     # TypeScript domain, idempotency & compliance audit tests (Vitest)
npm run test:all             # Full SWE TypeScript + Data Science Python risk_engine test suite
npm run build                # Strict TypeScript check + production Vite bundle
./ops/deploy-pipeline.sh     # Tests + build + headless `claude -p` SRE reliability gate
```

## Repository Structure

| Path | Team | Purpose |
|---|---|---|
| `src/domain/money.ts` | SWE | Multi-currency minor-unit formatting and parsing (`ISO 4217`) |
| `src/domain/refunds.ts` | SWE | Dashboard refunds, `refund.created` webhook handler, compliance audit chain |
| `src/components/` | SWE | React merchant overview, `PaymentDetail` drawer, `RefundDialog` & `Toast` |
| `risk_engine/velocity_scorer.py` | Data Science | Real-time payment velocity z-score & `0–100` risk evaluation |
| `ops/sre-reliability-checklist.md` | SRE | Pre-deployment reliability checklist (`SRE-01` through `SRE-05`) |
| `ops/deploy-pipeline.sh` | SRE / CI | Release pipeline running tests + headless `claude -p` reliability gate |
| `CLAUDE.md` / `REVIEW.md` | Platform | Agent context, financial invariants, and automated PR review rules |
