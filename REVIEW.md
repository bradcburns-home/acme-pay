# REVIEW.md — Acme Pay Automated Code Review Rules

Focus strictly on defects that would break production settlement, compliance audits, or financial invariants:

1. **Block on money-math or currency-exponent bugs:** Flag any `float` math on currency or hardcoded `/ 100` assumptions that corrupt zero-decimal currencies (`JPY`).
2. **Block on non-idempotent state mutations:** Flag webhook or retry handlers lacking `(provider, eventId)` or `idempotencyKey` deduplication.
3. **Block on missing or non-atomic compliance audit writes:** Any refund or payout state change must write a structured, hash-chained audit record with operator actor, reason, and provider IDs.
4. **Block on PCI / PII leakage:** Flag any log or error string emitting full card numbers, account numbers, or secrets.
5. **Skip stylistic nitpicks:** Ignore formatting preferences already covered by TypeScript (`npm run typecheck`).
