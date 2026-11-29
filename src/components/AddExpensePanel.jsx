import React, { useState, useEffect, useMemo } from 'react';
import {
  toPaise,
  formatPaise,
  getTodayDateString,
  calculateEqualSplit,
  calculatePercentSplit,
  calculateSharesSplit,
} from '../utils/paiseMath';
import {
  Utensils,
  Plane,
  Home,
  Zap,
  MoreHorizontal,
  IndianRupee,
  Calendar,
  Users,
  CheckSquare,
  Square,
  AlertCircle,
  Plus,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'Food', label: 'Food', icon: Utensils },
  { id: 'Travel', label: 'Travel', icon: Plane },
  { id: 'Flat/Rent', label: 'Rent', icon: Home },
  { id: 'Utilities', label: 'Bills', icon: Zap },
  { id: 'Other', label: 'Other', icon: MoreHorizontal },
];

export default function AddExpensePanel({ members = [], onAddExpense }) {
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [category, setCategory] = useState('Food');

  // Payer state
  const [isMultiPayer, setIsMultiPayer] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState(members[0]?.id || '');
  const [multiPayerInputs, setMultiPayerInputs] = useState({});

  // Split method: 'equal' | 'exact' | 'percent' | 'shares'
  const [splitMethod, setSplitMethod] = useState('equal');

  // Participants selection for Equal split
  const [selectedParticipants, setSelectedParticipants] = useState(
    members.map((m) => m.id)
  );

  // Exact split inputs (in rupees)
  const [exactInputs, setExactInputs] = useState({});

  // Percent split inputs (in %)
  const [percentInputs, setPercentInputs] = useState({});

  // Shares / weights inputs
  const [sharesInputs, setSharesInputs] = useState({});

  const [formError, setFormError] = useState('');

  // Keep singlePayerId valid if members change
  useEffect(() => {
    if (members.length > 0 && !members.some((m) => m.id === singlePayerId)) {
      setSinglePayerId(members[0].id);
    }
  }, [members, singlePayerId]);

  const memberListOrder = useMemo(() => members.map((m) => m.id), [members]);
  const totalAmountPaise = useMemo(() => toPaise(amountInput), [amountInput]);

  // Handle equal participants toggle
  const toggleParticipant = (memberId) => {
    setSelectedParticipants((prev) => {
      if (prev.includes(memberId)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((id) => id !== memberId);
      } else {
        return [...prev, memberId];
      }
    });
  };

  const selectAllParticipants = () => {
    setSelectedParticipants(members.map((m) => m.id));
  };

  // Compute calculated shares based on current split method
  const computedShares = useMemo(() => {
    if (totalAmountPaise <= 0) return {};

    if (splitMethod === 'equal') {
      return calculateEqualSplit(totalAmountPaise, selectedParticipants, memberListOrder);
    }

    if (splitMethod === 'exact') {
      const shares = {};
      members.forEach((m) => {
        const val = toPaise(exactInputs[m.id]);
        if (val > 0) shares[m.id] = val;
      });
      return shares;
    }

    if (splitMethod === 'percent') {
      const pcts = {};
      members.forEach((m) => {
        pcts[m.id] = Number(percentInputs[m.id]) || 0;
      });
      return calculatePercentSplit(totalAmountPaise, pcts, memberListOrder);
    }

    if (splitMethod === 'shares') {
      const w = {};
      members.forEach((m) => {
        w[m.id] = Number(sharesInputs[m.id]) || 0;
      });
      return calculateSharesSplit(totalAmountPaise, w, memberListOrder);
    }

    return {};
  }, [
    splitMethod,
    totalAmountPaise,
    selectedParticipants,
    exactInputs,
    percentInputs,
    sharesInputs,
    memberListOrder,
    members,
  ]);

  // Validation details
  const splitValidation = useMemo(() => {
    const totalAssignedPaise = Object.values(computedShares).reduce((a, b) => a + b, 0);
    const diffPaise = totalAmountPaise - totalAssignedPaise;

    if (splitMethod === 'exact') {
      return {
        isValid: diffPaise === 0 && totalAmountPaise > 0,
        diffPaise,
        message:
          diffPaise === 0
            ? 'Split matches total exactly'
            : diffPaise > 0
            ? `Remaining to assign: ${formatPaise(diffPaise)}`
            : `Over assigned by: ${formatPaise(Math.abs(diffPaise))}`,
      };
    }

    if (splitMethod === 'percent') {
      const totalPct = members.reduce((sum, m) => sum + (Number(percentInputs[m.id]) || 0), 0);
      const isHundred = Math.abs(totalPct - 100) < 0.01;
      return {
        isValid: isHundred && totalAmountPaise > 0,
        diffPct: 100 - totalPct,
        message: isHundred
          ? 'Percentages sum to 100%'
          : totalPct < 100
          ? `Add ${(100 - totalPct).toFixed(1)}% more`
          : `Over 100% by ${(totalPct - 100).toFixed(1)}%`,
      };
    }

    if (splitMethod === 'shares') {
      const totalWeight = members.reduce((sum, m) => sum + (Number(sharesInputs[m.id]) || 0), 0);
      return {
        isValid: totalWeight > 0 && totalAmountPaise > 0,
        message: totalWeight > 0 ? `Total weight: ${totalWeight}` : 'Enter at least one share weight',
      };
    }

    // Equal split
    return {
      isValid: selectedParticipants.length > 0 && totalAmountPaise > 0,
      message: `${selectedParticipants.length} people selected`,
    };
  }, [
    splitMethod,
    totalAmountPaise,
    computedShares,
    members,
    percentInputs,
    sharesInputs,
    selectedParticipants,
  ]);

  // Multi-payer validation
  const multiPayerValidation = useMemo(() => {
    if (!isMultiPayer) return { isValid: true };
    const paidSumPaise = members.reduce(
      (sum, m) => sum + toPaise(multiPayerInputs[m.id]),
      0
    );
    const diff = totalAmountPaise - paidSumPaise;
    return {
      isValid: diff === 0 && totalAmountPaise > 0,
      diffPaise: diff,
      message:
        diff === 0
          ? 'Payer totals match'
          : diff > 0
          ? `Missing ${formatPaise(diff)} in payments`
          : `Overpaid by ${formatPaise(Math.abs(diff))}`,
    };
  }, [isMultiPayer, members, multiPayerInputs, totalAmountPaise]);

  // Form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!description.trim()) {
      setFormError('Please enter a description for the expense.');
      return;
    }

    if (totalAmountPaise <= 0) {
      setFormError('Please enter a valid expense amount greater than ₹0.');
      return;
    }

    if (!splitValidation.isValid) {
      setFormError('Please ensure the split distribution is valid.');
      return;
    }

    if (isMultiPayer && !multiPayerValidation.isValid) {
      setFormError('Please ensure the multi-payer amounts sum up to the total amount.');
      return;
    }

    // Build payload
    const expenseData = {
      description: description.trim(),
      amountPaise: totalAmountPaise,
      date: date || getTodayDateString(),
      category,
      splitMethod,
      shares: computedShares,
    };

    if (isMultiPayer) {
      const payers = [];
      members.forEach((m) => {
        const amt = toPaise(multiPayerInputs[m.id]);
        if (amt > 0) {
          payers.push({ memberId: m.id, amountPaise: amt });
        }
      });
      expenseData.payers = payers;
      expenseData.payerId = null;
    } else {
      expenseData.payerId = singlePayerId;
      expenseData.payers = null;
    }

    onAddExpense(expenseData);

    // Reset form fields
    setDescription('');
    setAmountInput('');
    setExactInputs({});
    setPercentInputs({});
    setSharesInputs({});
    setMultiPayerInputs({});
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-5">
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Plus className="w-4 h-4" />
          </span>
          Add New Expense
        </h2>
        <span className="text-xs text-slate-400">All math in exact paise</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Description & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Description
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Dinner at Meghana Foods"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-medium">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-8 pr-3 py-2 text-sm font-mono font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Date & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Category
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex-1 min-w-[50px] py-1.5 px-2 rounded-xl text-xs font-medium flex flex-col items-center gap-1 border transition ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[10px]">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Paid By Section */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Paid by:
            </label>
            <button
              type="button"
              onClick={() => setIsMultiPayer(!isMultiPayer)}
              className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium underline underline-offset-2"
            >
              {isMultiPayer ? 'Single payer instead' : 'Multiple people paid?'}
            </button>
          </div>

          {!isMultiPayer ? (
            <select
              value={singlePayerId}
              onChange={(e) => setSinglePayerId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">
                Enter amount paid by each person:
              </div>
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-200 truncate">{m.name}</span>
                  <div className="relative w-32">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500 text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={multiPayerInputs[m.id] || ''}
                      onChange={(e) =>
                        setMultiPayerInputs({
                          ...multiPayerInputs,
                          [m.id]: e.target.value,
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-6 pr-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              ))}
              <div
                className={`text-[11px] mt-2 font-medium ${
                  multiPayerValidation.isValid ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {multiPayerValidation.message}
              </div>
            </div>
          )}
        </div>

        {/* Split Method Tabs */}
        <div className="pt-2 border-t border-slate-800/80">
          <label className="block text-xs font-medium text-slate-400 mb-2">
            Split Method
          </label>
          <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'equal', label: 'Equal' },
              { id: 'exact', label: 'Exact ₹' },
              { id: 'percent', label: 'Percent %' },
              { id: 'shares', label: 'Shares' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSplitMethod(tab.id)}
                className={`py-1.5 text-xs font-medium rounded-lg transition ${
                  splitMethod === tab.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Equal Split */}
          {splitMethod === 'equal' && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                <span>Select who shares this expense:</span>
                <button
                  type="button"
                  onClick={selectAllParticipants}
                  className="text-emerald-400 hover:underline"
                >
                  Select all
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {members.map((m) => {
                  const isChecked = selectedParticipants.includes(m.id);
                  const sharePaise = computedShares[m.id] || 0;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleParticipant(m.id)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition ${
                        isChecked
                          ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-100'
                          : 'bg-slate-950 border-slate-800/80 text-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-600 shrink-0" />
                        )}
                        <span className="text-xs truncate">{m.name}</span>
                      </div>
                      {isChecked && (
                        <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                          {formatPaise(sharePaise)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 2: Exact ₹ Split */}
          {splitMethod === 'exact' && (
            <div className="mt-3 space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">
                Enter exact rupee share for each person:
              </div>
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-200 truncate">{m.name}</span>
                  <div className="relative w-32">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500 text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={exactInputs[m.id] || ''}
                      onChange={(e) =>
                        setExactInputs({
                          ...exactInputs,
                          [m.id]: e.target.value,
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-6 pr-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              ))}
              <div
                className={`text-[11px] mt-2 font-medium ${
                  splitValidation.isValid ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {splitValidation.message}
              </div>
            </div>
          )}

          {/* Tab 3: Percent % Split */}
          {splitMethod === 'percent' && (
            <div className="mt-3 space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">
                Enter percentage for each person (must equal 100%):
              </div>
              {members.map((m) => {
                const sharePaise = computedShares[m.id] || 0;
                return (
                  <div key={m.id} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-200 truncate">{m.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-emerald-400">
                        {formatPaise(sharePaise)}
                      </span>
                      <div className="relative w-20">
                        <input
                          type="number"
                          step="0.1"
                          placeholder="0"
                          value={percentInputs[m.id] || ''}
                          onChange={(e) =>
                            setPercentInputs({
                              ...percentInputs,
                              [m.id]: e.target.value,
                            })
                          }
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pr-5 pl-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-right"
                        />
                        <span className="absolute inset-y-0 right-0 pr-1.5 flex items-center pointer-events-none text-slate-500 text-xs">
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div
                className={`text-[11px] mt-2 font-medium ${
                  splitValidation.isValid ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {splitValidation.message}
              </div>
            </div>
          )}

          {/* Tab 4: Shares / Weight Split */}
          {splitMethod === 'shares' && (
            <div className="mt-3 space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">
                Enter relative weight/shares (e.g. 1 share, 2 shares):
              </div>
              {members.map((m) => {
                const sharePaise = computedShares[m.id] || 0;
                return (
                  <div key={m.id} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-200 truncate">{m.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-emerald-400">
                        {formatPaise(sharePaise)}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="1"
                        value={sharesInputs[m.id] || ''}
                        onChange={(e) =>
                          setSharesInputs({
                            ...sharesInputs,
                            [m.id]: e.target.value,
                          })
                        }
                        className="w-20 bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-right"
                      />
                    </div>
                  </div>
                );
              })}
              <div className="text-[11px] mt-2 font-medium text-emerald-400">
                {splitValidation.message}
              </div>
            </div>
          )}
        </div>

        {/* Error message */}
        {formError && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-sm shadow-md shadow-emerald-950/40 active:scale-[0.99] transition flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </form>
    </div>
  );
}
