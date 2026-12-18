import { useState, useEffect, useCallback } from 'react';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import './Wallet.css';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

const TX_TYPE_LABELS = {
  topup: { label: 'Wallet Top-Up', cls: 'op-wlt-badge--topup' },
  commission_deduction: { label: 'Commission Deducted', cls: 'op-wlt-badge--debit' },
  commission_refund: { label: 'Commission Refund', cls: 'op-wlt-badge--refund' },
  admin_adjustment: { label: 'Admin Adjustment', cls: 'op-wlt-badge--admin' },
};

export default function OperatorWallet() {
  const [walletInfo, setWalletInfo] = useState({
    balance: 0,
    minWalletBalance: 100,
    isParent: false,
    isLow: false,
    walletExists: false,
  });
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState('');

  // Top-up state
  const [topupAmount, setTopupAmount] = useState('1000');
  const [topupLoading, setTopupLoading] = useState(false);
  const [topupSuccess, setTopupSuccess] = useState('');
  const [topupError, setTopupError] = useState('');

  // Ledger state
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState('');
  const [filterType, setFilterType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchWallet = useCallback(async () => {
    setWalletError('');
    try {
      const res = await api.get('/wallet/my-wallet');
      setWalletInfo({
        balance: res.data.balance ?? 0,
        minWalletBalance: res.data.minWalletBalance ?? 100,
        isParent: Boolean(res.data.isParent),
        isLow: Boolean(res.data.isLow),
        walletExists: Boolean(res.data.walletExists),
      });
    } catch (err) {
      setWalletError(err.response?.data?.message || 'Failed to load company wallet');
    } finally {
      setWalletLoading(false);
    }
  }, []);

  const fetchTransactions = useCallback(async (targetPage) => {
    setTxError('');
    try {
      const params = { page: targetPage, limit: 15 };
      if (filterType) params.type = filterType;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/wallet/transactions', { params });
      setTransactions(res.data.transactions || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalCount(res.data.total || 0);
    } catch (err) {
      setTxError(err.response?.data?.message || 'Failed to load wallet ledger');
    } finally {
      setTxLoading(false);
    }
  }, [filterType, startDate, endDate]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/wallet/my-wallet');
        if (active) {
          setWalletInfo({
            balance: res.data.balance ?? 0,
            minWalletBalance: res.data.minWalletBalance ?? 100,
            isParent: Boolean(res.data.isParent),
            isLow: Boolean(res.data.isLow),
            walletExists: Boolean(res.data.walletExists),
          });
        }
      } catch (err) {
        if (active) {
          setWalletError(err.response?.data?.message || 'Failed to load company wallet');
        }
      } finally {
        if (active) setWalletLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = { page, limit: 15 };
        if (filterType) params.type = filterType;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const res = await api.get('/wallet/transactions', { params });
        if (active) {
          setTransactions(res.data.transactions || []);
          setTotalPages(res.data.totalPages || 1);
          setTotalCount(res.data.total || 0);
          setTxError('');
        }
      } catch (err) {
        if (active) {
          setTxError(err.response?.data?.message || 'Failed to load wallet ledger');
        }
      } finally {
        if (active) setTxLoading(false);
      }
    })();
    return () => { active = false; };
  }, [page, filterType, startDate, endDate]);

  const handleTopup = async (e) => {
    e.preventDefault();
    setTopupSuccess('');
    setTopupError('');

    const numericAmount = Number(topupAmount);
    if (!Number.isFinite(numericAmount) || numericAmount < 100 || numericAmount > 50000) {
      setTopupError('Please enter an amount between ₹100 and ₹50,000.');
      return;
    }

    setTopupLoading(true);
    try {
      const res = await api.post('/wallet/topup', { amount: numericAmount });
      setTopupSuccess(
        `Added ₹${numericAmount.toLocaleString()} via Demo Gateway (Ref: ${res.data.gatewayRef}). New Balance: ₹${Number(res.data.balance).toLocaleString()}`
      );
      await fetchWallet();
      if (page === 1) {
        await fetchTransactions(1);
      } else {
        setPage(1);
      }
      window.dispatchEvent(new Event('wallet-updated'));
    } catch (err) {
      setTopupError(err.response?.data?.message || 'Wallet top-up failed');
    } finally {
      setTopupLoading(false);
    }
  };

  const handleClearFilters = () => {
    setFilterType('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="op-wlt-page">
      <OperatorHeader />

      <main className="op-wlt-main">
        {/* ── Page Header ── */}
        <div className="op-wlt-header">
          <div>
            <div className="op-wlt-header__category">
              <span>●</span> PREPAID COMMISSION LEDGER
            </div>
            <h1 className="op-wlt-header__title">Company Prepaid Wallet</h1>
            <p className="op-wlt-header__subtitle">
              Manage your company&apos;s prepaid commission wallet shared across parent and branch offices
            </p>
          </div>
          <span className={`op-wlt-role-chip ${walletInfo.isParent ? 'op-wlt-role-chip--parent' : 'op-wlt-role-chip--branch'}`}>
            {walletInfo.isParent ? '🏢 Parent Company Account' : '🏬 Branch View (Read-Only)'}
          </span>
        </div>

        {walletError && (
          <div className="op-wlt-alert op-wlt-alert--error">⚠️ {walletError}</div>
        )}

        {/* ── Low Balance Warning Banner ── */}
        {!walletLoading && walletInfo.isLow && (
          <div className="op-wlt-alert op-wlt-alert--warning">
            <div>
              <strong>⚠️ Low Wallet Balance Warning:</strong> Your company wallet balance (
              <strong>₹{Number(walletInfo.balance).toLocaleString()}</strong>) is below the platform minimum of{' '}
              <strong>₹{Number(walletInfo.minWalletBalance).toLocaleString()}</strong>. Keep your balance above the minimum to ensure your buses stay visible for new bookings.
            </div>
          </div>
        )}

        {/* ── Top Grid: Balance Card + Top-up Form / Read-Only Notice ── */}
        <div className="op-wlt-top-grid">
          {/* Left: Balance Card */}
          <section className={`op-wlt-balance-card ${walletInfo.isLow ? 'op-wlt-balance-card--low' : ''}`}>
            <div className="op-wlt-balance-card__top">
              <span className="op-wlt-balance-card__label">Available Wallet Balance</span>
              <span className={`op-wlt-status-pill ${walletInfo.isLow ? 'op-wlt-status-pill--low' : 'op-wlt-status-pill--ok'}`}>
                {walletInfo.isLow ? 'Low Balance' : 'Active & Healthy'}
              </span>
            </div>

            <div className={`op-wlt-balance-card__amount ${walletInfo.balance < 0 ? 'op-wlt-balance-card__amount--negative' : ''}`}>
              {walletLoading ? '...' : `₹${Number(walletInfo.balance).toLocaleString()}`}
            </div>

            <div className="op-wlt-balance-card__meta">
              <div className="op-wlt-meta-item">
                <span className="op-wlt-meta-item__label">Minimum Required Balance</span>
                <span className="op-wlt-meta-item__val">₹{Number(walletInfo.minWalletBalance).toLocaleString()}</span>
              </div>
              <div className="op-wlt-meta-item">
                <span className="op-wlt-meta-item__label">Ledger Transactions</span>
                <span className="op-wlt-meta-item__val">{totalCount} entries</span>
              </div>
            </div>

            <p className="op-wlt-balance-card__hint">
              Customers pay fare (Cash or UPI) directly at drop-off. Platform commission is automatically deducted from this wallet when parcels are received.
            </p>
          </section>

          {/* Right: Top-Up Form (Parent Only) or Read-Only Notice (Branch) */}
          <section className="op-wlt-topup-card">
            {walletInfo.isParent ? (
              <>
                <div className="op-wlt-topup-card__hdr">
                  <div>
                    <h2 className="op-wlt-topup-card__title">Add Wallet Funds</h2>
                    <p className="op-wlt-topup-card__sub">Instant credit via simulated payment gateway</p>
                  </div>
                  <span className="op-wlt-demo-tag">DEMO GATEWAY</span>
                </div>

                <div className="op-wlt-demo-notice">
                  ℹ️ <strong>Demo payment, no real money is charged.</strong> Credits are applied immediately for testing.
                </div>

                {topupSuccess && <div className="op-wlt-alert op-wlt-alert--success">✅ {topupSuccess}</div>}
                {topupError && <div className="op-wlt-alert op-wlt-alert--error">⚠️ {topupError}</div>}

                <form onSubmit={handleTopup} className="op-wlt-topup-form">
                  <label className="op-wlt-label" htmlFor="topup-amount-input">
                    Top-Up Amount (₹100 – ₹50,000)
                  </label>
                  <div className="op-wlt-input-wrap">
                    <span className="op-wlt-currency-prefix">₹</span>
                    <input
                      id="topup-amount-input"
                      type="number"
                      min="100"
                      max="50000"
                      step="1"
                      required
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                      className="op-wlt-input"
                      placeholder="Enter amount (e.g. 1000)"
                    />
                  </div>

                  <div className="op-wlt-quick-row">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTopupAmount(String(amt))}
                        className={`op-wlt-quick-btn ${Number(topupAmount) === amt ? 'op-wlt-quick-btn--active' : ''}`}
                      >
                        + ₹{amt.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={topupLoading}
                    className="op-wlt-submit-btn"
                  >
                    {topupLoading
                      ? 'Processing Demo Top-Up...'
                      : `Top Up ₹${Number(topupAmount || 0).toLocaleString()} (Demo)`}
                  </button>
                </form>
              </>
            ) : (
              <div className="op-wlt-branch-readonly">
                <div className="op-wlt-branch-readonly__icon">🔒</div>
                <h2 className="op-wlt-topup-card__title">Branch Read-Only View</h2>
                <p className="op-wlt-branch-readonly__desc">
                  All branches share the parent company&apos;s prepaid wallet. Only the parent company operator account can add funds via top-up.
                </p>
                <p className="op-wlt-branch-readonly__note">
                  If the balance is low, please ask your parent company administrator to top up the wallet.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* ── Transaction Ledger Section ── */}
        <section className="op-wlt-ledger-card">
          <div className="op-wlt-ledger-hdr">
            <div>
              <h2 className="op-wlt-ledger-title">Wallet Transaction Ledger</h2>
              <p className="op-wlt-ledger-sub">Complete audit history of top-ups, commission deductions, refunds, and adjustments</p>
            </div>
            {(filterType || startDate || endDate) && (
              <button type="button" onClick={handleClearFilters} className="op-wlt-clear-btn">
                Clear Filters
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="op-wlt-filters">
            <div className="op-wlt-filter-field">
              <label className="op-wlt-label" htmlFor="tx-type-filter">Transaction Type</label>
              <select
                id="tx-type-filter"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setPage(1);
                }}
                className="op-wlt-select"
              >
                <option value="">All Types</option>
                <option value="topup">Wallet Top-Up</option>
                <option value="commission_deduction">Commission Deduction</option>
                <option value="commission_refund">Commission Refund</option>
                <option value="admin_adjustment">Admin Adjustment</option>
              </select>
            </div>

            <div className="op-wlt-filter-field">
              <label className="op-wlt-label" htmlFor="tx-start-date">From Date</label>
              <input
                id="tx-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="op-wlt-date-input"
              />
            </div>

            <div className="op-wlt-filter-field">
              <label className="op-wlt-label" htmlFor="tx-end-date">To Date</label>
              <input
                id="tx-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="op-wlt-date-input"
              />
            </div>
          </div>

          {txError && <div className="op-wlt-alert op-wlt-alert--error">⚠️ {txError}</div>}

          {txLoading ? (
            <div className="op-wlt-empty">Loading wallet ledger...</div>
          ) : transactions.length === 0 ? (
            <div className="op-wlt-empty">
              <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>📒</div>
              <strong>No transactions recorded yet</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#7d6e64' }}>
                Top-ups and automatic parcel commission deductions will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="op-wlt-table-wrap">
                <table className="op-wlt-table">
                  <thead>
                    <tr>
                      <th>Date &amp; Time</th>
                      <th>Type</th>
                      <th>Details / Reference</th>
                      <th>Actor</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th style={{ textAlign: 'right' }}>Balance After</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => {
                      const badge = TX_TYPE_LABELS[tx.type] || { label: tx.type, cls: 'op-wlt-badge--admin' };
                      const isCredit = tx.direction === 'credit';
                      return (
                        <tr key={tx._id}>
                          <td className="op-wlt-td-date">{formatDateTime(tx.createdAt)}</td>
                          <td>
                            <span className={`op-wlt-badge ${badge.cls}`}>{badge.label}</span>
                          </td>
                          <td>
                            <div className="op-wlt-tx-note">{tx.note || '—'}</div>
                            {tx.gatewayRef && (
                              <div className="op-wlt-tx-ref">Ref: {tx.gatewayRef}</div>
                            )}
                            {tx.booking && (
                              <div className="op-wlt-tx-ref">Booking: #{tx.booking.toString().slice(-6)}</div>
                            )}
                          </td>
                          <td>
                            <span className="op-wlt-actor-tag">{tx.createdByRole}</span>
                          </td>
                          <td
                            style={{ textAlign: 'right' }}
                            className={isCredit ? 'op-wlt-amt--credit' : 'op-wlt-amt--debit'}
                          >
                            {isCredit ? '+' : '-'}₹{Number(tx.amount).toLocaleString()}
                          </td>
                          <td style={{ textAlign: 'right' }} className="op-wlt-td-bal">
                            ₹{Number(tx.balanceAfter).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="op-wlt-pagination">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="op-wlt-page-btn"
                  >
                    ← Previous
                  </button>
                  <span className="op-wlt-page-info">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="op-wlt-page-btn"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
