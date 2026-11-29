import React, { useState } from 'react';
import {
  formatPaise,
  formatIndianDate,
} from '../utils/paiseMath';
import {
  History,
  Search,
  Ban,
  Utensils,
  Plane,
  Home,
  Zap,
  MoreHorizontal,
  HandCoins,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Info,
} from 'lucide-react';

const CATEGORY_ICONS = {
  Food: Utensils,
  Travel: Plane,
  'Flat/Rent': Home,
  Utilities: Zap,
  Other: MoreHorizontal,
};

export default function LedgerHistory({
  entries = [],
  members = [],
  onVoidEntry,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [expandedEntryId, setExpandedEntryId] = useState(null);

  const [voidConfirmModal, setVoidConfirmModal] = useState({
    isOpen: false,
    entryId: null,
    reason: '',
  });

  const memberMap = {};
  members.forEach((m) => {
    memberMap[m.id] = m.name;
  });

  const filteredEntries = entries.filter((entry) => {
    const isVoid = !!entry.isVoided;

    if (filterType === 'voided' && !isVoid) return false;
    if (filterType === 'expense' && (entry.type !== 'expense' || isVoid)) return false;
    if (filterType === 'settlement' && (entry.type !== 'settlement' || isVoid)) return false;

    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();
    const descMatch = (entry.description || '').toLowerCase().includes(term);
    const noteMatch = (entry.note || '').toLowerCase().includes(term);
    const idMatch = (entry.id || '').toLowerCase().includes(term);
    const catMatch = (entry.category || '').toLowerCase().includes(term);

    let memberMatch = false;
    if (entry.payerId && (memberMap[entry.payerId] || '').toLowerCase().includes(term)) {
      memberMatch = true;
    }
    if (entry.fromMemberId && (memberMap[entry.fromMemberId] || '').toLowerCase().includes(term)) {
      memberMatch = true;
    }
    if (entry.toMemberId && (memberMap[entry.toMemberId] || '').toLowerCase().includes(term)) {
      memberMatch = true;
    }

    return descMatch || noteMatch || idMatch || catMatch || memberMatch;
  });

  const handleOpenVoidModal = (entryId) => {
    setVoidConfirmModal({
      isOpen: true,
      entryId,
      reason: '',
    });
  };

  const handleConfirmVoid = () => {
    if (voidConfirmModal.entryId) {
      onVoidEntry(voidConfirmModal.entryId, voidConfirmModal.reason.trim());
      setVoidConfirmModal({ isOpen: false, entryId: null, reason: '' });
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 mb-4 gap-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
            <History className="w-4 h-4" />
          </span>
          <h2 className="text-base font-bold text-slate-900">Ledger History & Audit Log</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono font-medium">
            {filteredEntries.length}
          </span>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'expense', label: 'Expenses' },
            { id: 'settlement', label: 'Settlements' },
            { id: 'voided', label: 'Voided' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filterType === f.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by description, ID, payer, or category..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        />
      </div>

      {/* List of Entries */}
      {filteredEntries.length === 0 ? (
        <div className="py-8 text-center text-slate-400 text-xs">
          No transactions yet. Add an expense on the left to get started!
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const isVoid = !!entry.isVoided;
            const isSettlement = entry.type === 'settlement';
            const isExpanded = expandedEntryId === entry.id;
            const CatIcon = isSettlement
              ? HandCoins
              : CATEGORY_ICONS[entry.category] || MoreHorizontal;

            let payerText = '';
            if (isSettlement) {
              const fromName = memberMap[entry.fromMemberId] || 'Someone';
              const toName = memberMap[entry.toMemberId] || 'Someone';
              payerText = `${fromName} paid ${toName}`;
            } else if (entry.payers && Array.isArray(entry.payers)) {
              payerText = `Paid by ${entry.payers
                .map((p) => `${memberMap[p.memberId] || 'Someone'} (${formatPaise(p.amountPaise)})`)
                .join(', ')}`;
            } else {
              payerText = `Paid by ${memberMap[entry.payerId] || 'Someone'}`;
            }

            return (
              <div
                key={entry.id}
                className={`rounded-xl border transition-all ${
                  isVoid
                    ? 'bg-slate-50 border-slate-200 opacity-60'
                    : isSettlement
                    ? 'bg-teal-50/40 border-teal-200 hover:border-teal-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="p-3 flex items-start justify-between gap-3">
                  {/* Left: Icon & Title */}
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                        isVoid
                          ? 'bg-slate-100 text-slate-400'
                          : isSettlement
                          ? 'bg-teal-100/70 text-teal-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <CatIcon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold border border-slate-200">
                          {entry.id}
                        </span>
                        <h4
                          className={`text-sm font-semibold truncate ${
                            isVoid ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {isSettlement ? entry.note || 'Settlement Payment' : entry.description}
                        </h4>
                        {isVoid && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-200">
                            Voided
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 flex-wrap">
                        <span>{formatIndianDate(entry.date)}</span>
                        <span>•</span>
                        <span className="text-slate-700 font-medium">{payerText}</span>
                        {!isSettlement && entry.splitMethod && (
                          <>
                            <span>•</span>
                            <span className="capitalize text-slate-500">
                              Split: {entry.splitMethod}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount & Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div
                        className={`text-sm font-bold font-mono ${
                          isVoid
                            ? 'line-through text-slate-400'
                            : isSettlement
                            ? 'text-teal-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatPaise(entry.amountPaise)}
                      </div>
                    </div>

                    {!isSettlement && (
                      <button
                        onClick={() =>
                          setExpandedEntryId(isExpanded ? null : entry.id)
                        }
                        title="View share breakdown"
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    {!isVoid && (
                      <button
                        onClick={() => handleOpenVoidModal(entry.id)}
                        title="Void entry (Preserves audit history)"
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Shares Breakdown */}
                {isExpanded && !isSettlement && entry.shares && (
                  <div className="px-3 pb-3 pt-2 border-t border-slate-100 mt-1">
                    <div className="text-[10px] uppercase font-semibold text-slate-400 mb-1.5 tracking-wider">
                      Individual Share Breakdown:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                      {Object.entries(entry.shares).map(([memId, sharePaise]) => (
                        <div
                          key={memId}
                          className="bg-slate-50 px-2 py-1 rounded-md border border-slate-200 flex justify-between items-center"
                        >
                          <span className="text-slate-600 truncate mr-1">
                            {memberMap[memId] || memId}:
                          </span>
                          <span className="font-mono font-semibold text-slate-900">
                            {formatPaise(sharePaise)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Void reason audit line */}
                {isVoid && entry.voidReason && (
                  <div className="px-3 py-1.5 bg-rose-50 border-t border-rose-100 text-[11px] text-rose-700 flex items-center gap-1.5 rounded-b-xl">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>Void Reason: {entry.voidReason}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Void Confirmation Modal */}
      {voidConfirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900">
                Void Entry {voidConfirmModal.entryId}?
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              In PayUpBruh, entries are <strong>never hard-deleted</strong>. Voiding an entry reverses its financial impact on all balances while keeping an indelible audit log entry for the group.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Reason for voiding (optional):
              </label>
              <input
                type="text"
                value={voidConfirmModal.reason}
                onChange={(e) =>
                  setVoidConfirmModal({
                    ...voidConfirmModal,
                    reason: e.target.value,
                  })
                }
                placeholder="e.g. Duplicate entry, incorrect amount, cancelled plan"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  setVoidConfirmModal({ isOpen: false, entryId: null, reason: '' })
                }
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition"
              >
                Confirm Void
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
