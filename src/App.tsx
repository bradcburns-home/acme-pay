import React, { useMemo, useState } from "react";
import { PaymentDetail } from "./components/PaymentDetail";
import { formatMoney } from "./domain/money";
import { createLedgerStore, issueRefund } from "./domain/refunds";
import { SEED_PAYMENTS } from "./domain/seed";
import { RefundReason } from "./domain/types";

export const App: React.FC = () => {
  const [store] = useState(() => createLedgerStore(SEED_PAYMENTS));
  const [, setVersion] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const payments = Array.from(store.payments.values());
  const selectedPayment = selectedId ? store.payments.get(selectedId) ?? null : null;

  const selectedAudits = useMemo(
    () => store.auditLogs.filter((a) => a.paymentId === selectedId),
    [store.auditLogs.length, selectedId]
  );

  const handleIssueRefund = async (params: {
    amountMinor: number;
    reason: RefundReason;
    idempotencyKey: string;
  }) => {
    if (!selectedPayment) return;
    issueRefund(store, {
      paymentId: selectedPayment.id,
      amountMinor: params.amountMinor,
      reason: params.reason,
      idempotencyKey: params.idempotencyKey,
      actor: { userId: "usr_nora_01", email: "nora.halvorsen@acmepay.com" },
    });
    setVersion((v) => v + 1);
  };

  return (
    <div className="app-shell">
      <nav className="sidebar">
        <div className="brand">Acme Pay</div>
        <div className="merchant-pill">E &amp; O</div>
        <ul className="nav-list">
          <li className="active">Overview</li>
          <li>Payments</li>
          <li>Customers</li>
          <li>Products</li>
          <li>Payouts</li>
          <li>Reports</li>
        </ul>
      </nav>

      <main className="main-content">
        <header className="top-bar">
          <div className="breadcrumb">E &amp; O / Overview</div>
          <div className="operator-chip">Nora Halvorsen</div>
        </header>

        <section className="hero-row">
          <div>
            <h1>Good afternoon, Nora.</h1>
            <p className="subtitle">Here’s how things are looking for the last 7 days.</p>
          </div>
          <div className="hero-actions">
            <button className="btn-secondary">Export</button>
            <button className="btn-primary">+ Create payment</button>
          </div>
        </section>

        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="eyebrow">
              GROSS VOLUME <span className="delta-pos">+14.2%</span>
            </div>
            <div className="kpi-value">$48.2k</div>
            <div className="muted">past 7d</div>
          </div>
          <div className="kpi-card">
            <div className="eyebrow">
              PAYMENTS <span className="delta-pos">+8.1%</span>
            </div>
            <div className="kpi-value">1,284</div>
            <div className="muted">past 7d</div>
          </div>
          <div className="kpi-card">
            <div className="eyebrow">
              NEW CUSTOMERS <span className="delta-pos">+5.4%</span>
            </div>
            <div className="kpi-value">312</div>
            <div className="muted">past 7d</div>
          </div>
          <div className="kpi-card">
            <div className="eyebrow">
              DISPUTE RATE <span className="delta-pos">-0.04%</span>
            </div>
            <div className="kpi-value">0.18%</div>
            <div className="muted">below 0.75% threshold</div>
          </div>
        </section>

        <section className="charts-grid">
          <div className="panel">
            <div className="panel-header">
              <h2>Net volume</h2>
              <span className="muted">This period vs. previous</span>
            </div>
            <svg viewBox="0 0 540 130" className="volume-chart" aria-label="Net volume chart">
              <defs>
                <linearGradient id="acmeArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D97757" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#D97757" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M10,95 C80,68 140,86 210,72 C280,58 350,36 430,44 C480,48 510,30 530,26 L530,120 L10,120 Z"
                fill="url(#acmeArea)"
              />
              <path
                d="M10,95 C80,68 140,86 210,72 C280,58 350,36 430,44 C480,48 510,30 530,26"
                fill="none"
                stroke="#C96442"
                strokeWidth="2.2"
              />
            </svg>
          </div>

          <div className="panel">
            <h2>Payment methods</h2>
            <div className="methods-row">
              <svg viewBox="0 0 100 100" className="donut">
                <circle cx="50" cy="50" r="34" fill="none" stroke="#EAE7DF" strokeWidth="14" />
                <circle
                  cx="50"
                  cy="50"
                  r="34"
                  fill="none"
                  stroke="#C96442"
                  strokeWidth="14"
                  strokeDasharray="152 214"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="34"
                  fill="none"
                  stroke="#141413"
                  strokeWidth="14"
                  strokeDasharray="38 214"
                  strokeDashoffset="-152"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <ul className="legend">
                <li>
                  <span>Card</span>
                  <strong>71%</strong>
                </li>
                <li>
                  <span>Apple Pay</span>
                  <strong>14%</strong>
                </li>
                <li>
                  <span>Acme Pay</span>
                  <strong>9%</strong>
                </li>
                <li>
                  <span>Bank debit</span>
                  <strong>6%</strong>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Recent payments</h2>
            <span className="muted">Click any payment to inspect risk score or issue refund</span>
          </div>
          <table className="payments-table">
            <thead>
              <tr>
                <th>Amount</th>
                <th>Status</th>
                <th>Customer</th>
                <th>Description</th>
                <th>Method</th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={selectedId === p.id ? "row-selected" : ""}
                >
                  <td className="amount-cell">
                    <strong>{formatMoney(p.amountMinor, p.currency)}</strong>{" "}
                    <span className="muted">{p.currency}</span>
                  </td>
                  <td>
                    <span className={`status-pill status-${p.status.toLowerCase().replace(" ", "-")}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>{p.customerName}</td>
                  <td className="muted">{p.description}</td>
                  <td className="muted">
                    {p.cardBrand} ···· {p.cardLast4}
                  </td>
                  <td className="muted">{p.riskScore} / 100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>

      {selectedPayment && (
        <PaymentDetail
          payment={selectedPayment}
          auditEntries={selectedAudits}
          onClose={() => setSelectedId(null)}
          onIssueRefund={handleIssueRefund}
        />
      )}
    </div>
  );
};
