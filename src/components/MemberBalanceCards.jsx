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

        // Avatar initials
        const initials = member.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div
            key={member.memberId}
            className={`relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 bg-slate-900/80 backdrop-blur-sm ${
              isCreditor
                ? 'border-emerald-500/40 hover:border-emerald-500 shadow-sm shadow-emerald-500/5'
                : isDebtor
                ? 'border-rose-500/40 hover:border-rose-500 shadow-sm shadow-rose-500/5'
                : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            {/* Top row: Name & Status Pill */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs tracking-wider shadow-inner ${
                    isCreditor
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : isDebtor
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {initials || <User className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-slate-100 truncate">
                    {member.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Paid {formatPaise(member.totalPaid)}
                  </p>
                </div>
              </div>

              {/* Status Pill */}
              <div>
                {isCreditor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    <ArrowUpRight className="w-3 h-3" />
                    gets back
                  </span>
                )}
                {isDebtor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                    <ArrowDownLeft className="w-3 h-3" />
                    owes
                  </span>
                )}
                {isSettled && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                    <CheckCircle2 className="w-3 h-3 text-slate-400" />
                    settled up
                  </span>
                )}
              </div>
            </div>

            {/* Net Amount Display */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-baseline justify-between">
              <span className="text-xs text-slate-400 font-medium">Net Balance:</span>
              <span
                className={`text-lg font-bold tracking-tight font-mono ${
                  isCreditor
                    ? 'text-emerald-400'
                    : isDebtor
                    ? 'text-rose-400'
                    : 'text-slate-400'
                }`}
              >
                {formatPaise(net, { showSign: true })}
              </span>
            </div>

            {/* Micro stats footer */}
            <div className="mt-2 grid grid-cols-2 text-[10px] text-slate-400 border-t border-slate-800/50 pt-2 gap-1">
              <div>
                Own Share: <span className="text-slate-300 font-medium">{formatPaise(member.totalShare)}</span>
              </div>
              <div className="text-right">
                Settled: <span className="text-slate-300 font-medium">{formatPaise(member.settlementsSent + member.settlementsReceived)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
