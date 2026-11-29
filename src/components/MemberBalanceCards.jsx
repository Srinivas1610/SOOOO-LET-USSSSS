import React from 'react';
import { formatPaise } from '../utils/paiseMath';
import { ArrowUpRight, ArrowDownLeft, CheckCircle2, User } from 'lucide-react';

export default function MemberBalanceCards({ balances = [] }) {
  if (!balances || balances.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {balances.map((member) => {
        const net = member.netBalance;
        const isCreditor = net > 0;
        const isDebtor = net < 0;
        const isSettled = net === 0;

        const initials = member.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div
            key={member.memberId}
            className={`relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 bg-white shadow-sm ${
              isCreditor
                ? 'border-emerald-200 hover:border-emerald-300'
                : isDebtor
                ? 'border-rose-200 hover:border-rose-300'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            {/* Top row: Name & Status Pill */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs tracking-wider ${
                    isCreditor
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isDebtor
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {initials || <User className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 truncate">
                    {member.name}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Paid {formatPaise(member.totalPaid)}
                  </p>
                </div>
              </div>

              {/* Status Pill */}
              <div>
                {isCreditor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ArrowUpRight className="w-3 h-3" />
                    gets back
                  </span>
                )}
                {isDebtor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    <ArrowDownLeft className="w-3 h-3" />
                    owes
                  </span>
                )}
                {isSettled && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    <CheckCircle2 className="w-3 h-3 text-slate-500" />
                    settled up
                  </span>
                )}
              </div>
            </div>

            {/* Net Amount Display */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs text-slate-500 font-medium">Net Balance</span>
              <span
                className={`text-lg font-bold tracking-tight font-mono ${
                  isCreditor
                    ? 'text-emerald-600'
                    : isDebtor
                    ? 'text-rose-600'
                    : 'text-slate-500'
                }`}
              >
                {formatPaise(net, { showSign: true })}
              </span>
            </div>

            {/* Micro stats footer */}
            <div className="mt-2 grid grid-cols-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 gap-1">
              <div>
                Share: <span className="text-slate-700 font-medium">{formatPaise(member.totalShare)}</span>
              </div>
              <div className="text-right">
                Settled: <span className="text-slate-700 font-medium">{formatPaise(member.settlementsSent + member.settlementsReceived)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
