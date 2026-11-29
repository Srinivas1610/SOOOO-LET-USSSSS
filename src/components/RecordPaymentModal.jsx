import React, { useState, useEffect } from 'react';
import {
  HandCoins,
  Calendar,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { toPaise, getTodayDateString } from '../utils/paiseMath';

export default function RecordPaymentModal({
  members = [],
  preFillData = null,
  onRecordPayment,
  onClose,
}) {
  const [fromMemberId, setFromMemberId] = useState(
    preFillData?.fromMemberId || members[0]?.id || ''
  );
  const [toMemberId, setToMemberId] = useState(
    preFillData?.toMemberId || (members[1] ? members[1].id : members[0]?.id || '')
  );
  const [amountInput, setAmountInput] = useState(
    preFillData?.amountPaise ? (preFillData.amountPaise / 100).toFixed(2) : ''
  );
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState(
    preFillData
      ? `Settlement: ${preFillData.fromName} -> ${preFillData.toName}`
      : 'Settlement Payment'
  );
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (preFillData) {
      if (preFillData.fromMemberId) setFromMemberId(preFillData.fromMemberId);
      if (preFillData.toMemberId) setToMemberId(preFillData.toMemberId);
      if (preFillData.amountPaise) setAmountInput((preFillData.amountPaise / 100).toFixed(2));
      if (preFillData.fromName && preFillData.toName) {
        setNote(`Settlement: ${preFillData.fromName} -> ${preFillData.toName}`);
      }
    }
  }, [preFillData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (fromMemberId === toMemberId) {
      setErrorMsg('Payer and Payee cannot be the same person.');
      return;
    }

    const amountPaise = toPaise(amountInput);
    if (amountPaise <= 0) {
      setErrorMsg('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    onRecordPayment({
      fromMemberId,
      toMemberId,
      amountPaise,
      date: date || getTodayDateString(),
      note: note.trim() || 'Direct Settlement',
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <HandCoins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Record Payment / Settlement
              </h3>
              <p className="text-xs text-slate-500">
                Logs direct transfer and settles debts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Payer and Payee selectors */}
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Who Paid? (Debtor)
              </label>
              <select
                value={fromMemberId}
                onChange={(e) => setFromMemberId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                To Whom? (Creditor)
              </label>
              <select
                value={toMemberId}
                onChange={(e) => setToMemberId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount and Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs font-medium">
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
                  className="w-full bg-white border border-slate-300 rounded-xl pl-7 pr-3 py-2 text-xs font-mono font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Note / Memo */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Note / Reference (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. GPay UPI, Cash, Bank Transfer"
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Record Settlement</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
