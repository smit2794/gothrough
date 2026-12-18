import { useState, useEffect, useCallback } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

const TX_TYPE_LABELS = {
  topup: 'Wallet Top-up',
  commission_deduction: 'Commission Deducted',
  commission_refund: 'Commission Refunded',
  admin_adjustment: 'Admin Adjustment',
};

const formatCurrency = (val) => {
  const num = Number(val || 0);
  const abs = Math.abs(num).toFixed(2);
  return num < 0 ? `-₹${abs}` : `₹${abs}`;
};

export default function AdminWallets() {
  const [wallets, setWallets] = useState([]);
  const [minWalletBalance, setMinWalletBalance] = useState(100);
  const [reconcileData, setReconcileData] = useState({
    discrepancies: [],
    missingDeductionsCount: 0,
    missingRefundsCount: 0,
    checkedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Ledger modal state
  const [ledgerOperator, setLedgerOperator] = useState(null);
  const [ledgerRows, setLedgerRows] = useState([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('');
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);
  const [ledgerTotal, setLedgerTotal] = useState(0);

  // Adjustment modal state
  const [adjustOperator, setAdjustOperator] = useState(null);
  const [adjustDirection, setAdjustDirection] = useState('credit');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustError, setAdjustError] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadWalletsAndReconcile = useCallback(async () => {
    try {
      setError('');
      const [walletsRes, reconcileRes] = await Promise.all([
        api.get('/admin/wallets'),
        api.get('/admin/wallets/reconcile'),
      ]);
      setWallets(walletsRes.data.wallets || []);
      setMinWalletBalance(walletsRes.data.minWalletBalance ?? 100);
      setReconcileData({
        discrepancies: reconcileRes.data.discrepancies || [],
        missingDeductionsCount: reconcileRes.data.missingDeductionsCount || 0,
        missingRefundsCount: reconcileRes.data.missingRefundsCount || 0,
        checkedAt: reconcileRes.data.checkedAt || null,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load operator wallets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [walletsRes, reconcileRes] = await Promise.all([
          api.get('/admin/wallets'),
          api.get('/admin/wallets/reconcile'),
        ]);
        if (cancelled) return;
        setWallets(walletsRes.data.wallets || []);
        setMinWalletBalance(walletsRes.data.minWalletBalance ?? 100);
        setReconcileData({
          discrepancies: reconcileRes.data.discrepancies || [],
          missingDeductionsCount: reconcileRes.data.missingDeductionsCount || 0,
          missingRefundsCount: reconcileRes.data.missingRefundsCount || 0,
          checkedAt: reconcileRes.data.checkedAt || null,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load operator wallets');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchLedger = useCallback(async (operatorId, page = 1, type = '') => {
    setLedgerLoading(true);
    setLedgerError('');
    try {
      const params = { page, limit: 15 };
      if (type) params.type = type;
      const res = await api.get(`/admin/wallets/${operatorId}/transactions`, { params });
      setLedgerRows(res.data.transactions || []);
      setLedgerPage(res.data.page || 1);
      setLedgerTotalPages(res.data.totalPages || 1);
      setLedgerTotal(res.data.total || 0);
      if (res.data.operator) {
        setLedgerOperator((prev) => ({
          ...(prev || {}),
          ...res.data.operator,
          balance: res.data.balance,
          isLow: res.data.isLow,
        }));
      }
    } catch (err) {
      setLedgerError(err.response?.data?.message || 'Failed to load wallet ledger');
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  const openLedgerModal = (walletRow) => {
    setLedgerOperator(walletRow);
    setLedgerTypeFilter('');
    setLedgerPage(1);
    fetchLedger(walletRow.operatorId, 1, '');
  };

  const openAdjustModal = (walletRow) => {
    setAdjustOperator(walletRow);
    setAdjustDirection('credit');
    setAdjustAmount('');
    setAdjustReason('');
    setAdjustError('');
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustOperator) return;
    setAdjustError('');

    const numAmount = Number(adjustAmount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setAdjustError('Please enter a valid positive amount.');
      return;
    }
    if (!adjustReason.trim()) {
      setAdjustError('A reason is required for every admin adjustment.');
      return;
    }

    setAdjustSubmitting(true);
    try {
      const res = await api.post(`/admin/wallets/${adjustOperator.operatorId}/adjust`, {
        direction: adjustDirection,
        amount: numAmount,
        reason: adjustReason.trim(),
      });
      setFeedbackMsg(
        `Adjusted ${adjustOperator.companyName || adjustOperator.name} (${adjustDirection === 'credit' ? '+' : '-'}₹${numAmount}). New balance: ${formatCurrency(res.data.balance)}.`
      );
      const targetId = adjustOperator.operatorId;
      setAdjustOperator(null);
      await loadWalletsAndReconcile();
      if (ledgerOperator && ledgerOperator.operatorId === targetId) {
        await fetchLedger(targetId, 1, ledgerTypeFilter);
      }
    } catch (err) {
      setAdjustError(err.response?.data?.message || 'Failed to adjust wallet');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const filteredWallets = wallets.filter((w) => {
    if (statusFilter === 'low' && !w.isLow) return false;
    if (statusFilter === 'healthy' && w.isLow) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${w.companyName || ''} ${w.name || ''} ${w.email || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const lowCount = wallets.filter((w) => w.isLow).length;
  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Operator Wallet Oversight
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Monitor parent company prepaid balances, inspect transaction ledgers, and apply manual adjustments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadWalletsAndReconcile();
            }}
            style={{
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '8px 14px',
              fontSize: '0.8125rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Refresh Balances
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: '1rem', padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', color: '#b91c1c', fontSize: '0.875rem', fontWeight: 600 }}>
            {error}
          </div>
        )}

        {feedbackMsg && (
          <div style={{ marginBottom: '1rem', padding: '12px 16px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', color: '#065f46', fontSize: '0.875rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <span>{feedbackMsg}</span>
            <button
              type="button"
              onClick={() => setFeedbackMsg('')}
              style={{ background: 'none', border: 'none', color: '#065f46', fontWeight: 800, cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={summaryCardStyle}>
            <div style={summaryLabelStyle}>OPERATOR COMPANIES</div>
            <div style={summaryValueStyle}>{wallets.length}</div>
          </div>
          <div style={summaryCardStyle}>
            <div style={summaryLabelStyle}>LOW BALANCE ACCOUNTS</div>
            <div style={{ ...summaryValueStyle, color: lowCount > 0 ? '#dc2626' : '#059669' }}>{lowCount}</div>
          </div>
          <div style={summaryCardStyle}>
            <div style={summaryLabelStyle}>MINIMUM THRESHOLD</div>
            <div style={summaryValueStyle}>{formatCurrency(minWalletBalance)}</div>
          </div>
          <div style={summaryCardStyle}>
            <div style={summaryLabelStyle}>COMBINED WALLET FLOAT</div>
            <div style={summaryValueStyle}>{formatCurrency(totalBalance)}</div>
          </div>
        </div>

        {/* Crash Reconciliation Alert */}
        {reconcileData.discrepancies.length > 0 ? (
          <div style={{ marginBottom: '1.25rem', padding: '14px 16px', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: '12px' }}>
            <div style={{ fontWeight: 800, color: '#9a3412', fontSize: '0.9rem', marginBottom: '6px' }}>
              Reconciliation Alert: {reconcileData.discrepancies.length} booking commission flag(s) missing ledger entries
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#7c2d12' }}>
              These bookings may have been interrupted between claiming the booking flag and writing the ledger row. Inspect the operator ledger and apply an admin adjustment if needed.
            </p>
            <div style={{ display: 'grid', gap: '6px' }}>
              {reconcileData.discrepancies.map((d) => (
                <div key={`${d.bookingId}-${d.issue}`} style={{ background: '#ffffff', border: '1px solid #fed7aa', borderRadius: '8px', padding: '8px 12px', fontSize: '0.78rem', color: '#0f172a', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    <strong>Booking #{String(d.bookingId).slice(-8).toUpperCase()}</strong> • {d.issue} • Bus: {d.busNumber || 'N/A'}
                  </span>
                  <span>
                    Commission: <strong>{formatCurrency(d.commissionAmount || 0)}</strong> ({d.commissionRate ?? '-'}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          !loading && (
            <div style={{ marginBottom: '1.25rem', padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', color: '#166534', fontSize: '0.8125rem', fontWeight: 600 }}>
              Ledger Reconciliation Check: All commission deductions and refunds match wallet ledger entries.
            </div>
          )
        )}

        {/* Filter Bar */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${wallets.length})` },
              { id: 'low', label: `Low Balance (${lowCount})` },
              { id: 'healthy', label: `Healthy (${wallets.length - lowCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: statusFilter === tab.id ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: statusFilter === tab.id ? '#eff6ff' : '#ffffff',
                  color: statusFilter === tab.id ? '#1d4ed8' : '#475569',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search company, operator, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              minWidth: '240px',
              outline: 'none',
            }}
          />
        </div>

        {/* Wallets Table */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
              Loading operator wallets...
            </div>
          ) : filteredWallets.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
              No matching operator companies found.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={thStyle}>Company / Parent Operator</th>
                    <th style={thStyle}>Verification</th>
                    <th style={thStyle}>Wallet Balance</th>
                    <th style={thStyle}>Status</th>
                    <th style={thStyle}>Last Updated</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWallets.map((w) => (
                    <tr key={w.operatorId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>
                          {w.companyName || w.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {w.name} • {w.email}
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: w.verificationStatus === 'approved' ? '#ecfdf5' : '#fef3c7',
                            color: w.verificationStatus === 'approved' ? '#047857' : '#b45309',
                          }}
                        >
                          {w.verificationStatus || 'pending'}
                        </span>
                        {w.isSuspended && (
                          <span style={{ marginLeft: '6px', padding: '3px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: '#fee2e2', color: '#b91c1c' }}>
                            suspended
                          </span>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: w.isLow ? '#dc2626' : '#0f172a' }}>
                          {formatCurrency(w.balance)}
                        </div>
                        {!w.walletExists && (
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>No wallet doc yet</div>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: w.isLow ? '#fef2f2' : '#ecfdf5',
                            color: w.isLow ? '#b91c1c' : '#065f46',
                            border: `1px solid ${w.isLow ? '#fecaca' : '#a7f3d0'}`,
                          }}
                        >
                          {w.isLow ? 'Low Balance' : 'Healthy'}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, fontSize: '0.8rem', color: '#64748b' }}>
                        {w.updatedAt ? new Date(w.updatedAt).toLocaleString() : '—'}
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => openLedgerModal(w)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            marginRight: '8px',
                          }}
                        >
                          View Ledger
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjustModal(w)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#2563eb',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Adjust Balance
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Ledger Modal */}
      {ledgerOperator && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalCardStyle, maxWidth: '860px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Wallet Ledger — {ledgerOperator.companyName || ledgerOperator.name}
                </h2>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Current Balance:{' '}
                  <strong style={{ color: ledgerOperator.isLow ? '#dc2626' : '#059669' }}>
                    {formatCurrency(ledgerOperator.balance)}
                  </strong>{' '}
                  • {ledgerTotal} total entry(s)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLedgerOperator(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, cursor: 'pointer', color: '#334155' }}
              >
                Close
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select
                value={ledgerTypeFilter}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setLedgerTypeFilter(nextType);
                  setLedgerPage(1);
                  fetchLedger(ledgerOperator.operatorId, 1, nextType);
                }}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              >
                <option value="">All Transaction Types</option>
                <option value="topup">Wallet Top-ups</option>
                <option value="commission_deduction">Commission Deductions</option>
                <option value="commission_refund">Commission Refunds</option>
                <option value="admin_adjustment">Admin Adjustments</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  const target = ledgerOperator;
                  openAdjustModal(target);
                }}
                style={{ padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                + Adjust This Wallet
              </button>
            </div>

            {ledgerError && (
              <div style={{ padding: '10px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c', fontSize: '0.82rem', marginBottom: '0.75rem' }}>
                {ledgerError}
              </div>
            )}

            <div style={{ maxHeight: '380px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
              {ledgerLoading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                  Loading ledger entries...
                </div>
              ) : ledgerRows.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                  No ledger transactions found.
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={thStyle}>Date</th>
                      <th style={thStyle}>Type</th>
                      <th style={thStyle}>Amount</th>
                      <th style={thStyle}>Balance After</th>
                      <th style={thStyle}>By</th>
                      <th style={thStyle}>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerRows.map((tx) => (
                      <tr key={tx._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ ...tdStyle, fontSize: '0.78rem', color: '#475569', whiteSpace: 'nowrap' }}>
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.8rem', fontWeight: 700 }}>
                          {TX_TYPE_LABELS[tx.type] || tx.type}
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.85rem', fontWeight: 800, color: tx.direction === 'credit' ? '#059669' : '#dc2626', whiteSpace: 'nowrap' }}>
                          {tx.direction === 'credit' ? '+' : '-'}₹{Number(tx.amount || 0).toFixed(2)}
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {formatCurrency(tx.balanceAfter)}
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.76rem', color: '#64748b' }}>
                          {tx.createdByRole || 'system'}
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.78rem', color: '#334155' }}>
                          {tx.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {ledgerTotalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  disabled={ledgerPage <= 1 || ledgerLoading}
                  onClick={() => fetchLedger(ledgerOperator.operatorId, ledgerPage - 1, ledgerTypeFilter)}
                  style={pagerBtnStyle(ledgerPage <= 1 || ledgerLoading)}
                >
                  Previous
                </button>
                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                  Page {ledgerPage} of {ledgerTotalPages}
                </span>
                <button
                  type="button"
                  disabled={ledgerPage >= ledgerTotalPages || ledgerLoading}
                  onClick={() => fetchLedger(ledgerOperator.operatorId, ledgerPage + 1, ledgerTypeFilter)}
                  style={pagerBtnStyle(ledgerPage >= ledgerTotalPages || ledgerLoading)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Adjust Balance Modal */}
      {adjustOperator && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalCardStyle, maxWidth: '460px' }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
              Adjust Operator Wallet
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#64748b' }}>
              {adjustOperator.companyName || adjustOperator.name} • Current Balance:{' '}
              <strong>{formatCurrency(adjustOperator.balance)}</strong>
            </p>

            {adjustError && (
              <div style={{ padding: '9px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c', fontSize: '0.82rem', marginBottom: '0.75rem' }}>
                {adjustError}
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <label style={labelStyle}>Adjustment Type</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setAdjustDirection('credit')}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: adjustDirection === 'credit' ? '2px solid #059669' : '1px solid #cbd5e1',
                      background: adjustDirection === 'credit' ? '#ecfdf5' : '#ffffff',
                      color: adjustDirection === 'credit' ? '#047857' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Credit (+ Add)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustDirection('debit')}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: adjustDirection === 'debit' ? '2px solid #dc2626' : '1px solid #cbd5e1',
                      background: adjustDirection === 'debit' ? '#fef2f2' : '#ffffff',
                      color: adjustDirection === 'debit' ? '#b91c1c' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Debit (- Deduct)
                  </button>
                </div>
                {adjustDirection === 'debit' && (
                  <p style={{ margin: '6px 0 0', fontSize: '0.75rem', color: '#b45309' }}>
                    Note: Admin debits may reduce this wallet below ₹0.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="Enter amount (e.g. 500)"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Reason (required for ledger audit)</label>
                <textarea
                  rows="3"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Explain why this manual credit/debit is being applied..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={adjustSubmitting}
                  onClick={() => setAdjustOperator(null)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: adjustDirection === 'credit' ? '#059669' : '#dc2626',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: adjustSubmitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {adjustSubmitting ? 'Applying...' : `Confirm ${adjustDirection === 'credit' ? 'Credit' : 'Debit'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const summaryCardStyle = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  padding: '1rem 1.15rem',
};

const summaryLabelStyle = {
  fontSize: '0.7rem',
  fontWeight: 800,
  color: '#64748b',
  letterSpacing: '0.05em',
  marginBottom: '6px',
};

const summaryValueStyle = {
  fontSize: '1.45rem',
  fontWeight: 900,
  color: '#0f172a',
};

const thStyle = {
  padding: '10px 14px',
  fontSize: '0.75rem',
  fontWeight: 800,
  color: '#475569',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const tdStyle = {
  padding: '12px 14px',
  verticalAlign: 'middle',
};

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1rem',
  zIndex: 1000,
};

const modalCardStyle = {
  width: '100%',
  background: '#ffffff',
  borderRadius: '14px',
  padding: '1.25rem',
  boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 700,
  color: '#334155',
  marginBottom: '5px',
};

const inputStyle = {
  width: '100%',
  padding: '9px 11px',
  borderRadius: '8px',
  border: '1.5px solid #cbd5e1',
  fontSize: '0.875rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const pagerBtnStyle = (disabled) => ({
  padding: '6px 12px',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  background: disabled ? '#f8fafc' : '#ffffff',
  color: disabled ? '#94a3b8' : '#0f172a',
  fontWeight: 700,
  fontSize: '0.8rem',
  cursor: disabled ? 'not-allowed' : 'pointer',
});
