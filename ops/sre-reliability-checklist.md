# SRE Pre-Deployment Reliability Checklist (`acme-pay`)

Every release candidate must pass all five reliability checks before promotion to staging or production:

- **`SRE-01` — Idempotent Mutations & Webhooks:** Every payment/refund write path and inbound webhook handler (`refund.created`) enforces an explicit idempotency or `(provider, eventId)` deduplication check so retries cannot double-apply balance changes.
- **`SRE-02` — Bounded Timeouts & Retry Backoff:** Any outbound network, provider, or database call sets an explicit timeout and caps retries (`<= 3`) with backoff/jitter (no unbounded immediate retry loops).
- **`SRE-03` — Atomic Ledger & Audit State:** Balance mutations and compliance audit records commit together in the same transaction/operation so partial failures cannot leave a refund without an audit record.
- **`SRE-04` — Zero Sensitive Data in Logs:** Application logs, errors, and UI payloads never emit raw card numbers (PANs), unmasked account numbers, or credentials (trailing 4 digits only).
- **`SRE-05` — Safe Multi-Currency Arithmetic:** All currency conversions, formatting, and risk calculations use integer minor units mapped via ISO 4217 exponents (e.g., `JPY` = 0 decimals; `USD`/`EUR`/`GBP` = 2 decimals)—never binary floating-point math on money.
