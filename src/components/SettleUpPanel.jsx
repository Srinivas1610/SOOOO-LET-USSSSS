import React from 'react';
import { ArrowRight, CheckCircle2, Sparkles, HandCoins } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function SettleUpPanel({
  settlePlan = [],
  onPreFillSettlement,
}) {
  const isAllSettled = settlePlan.length === 0;

  const triggerCelebration = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm mb-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
            <HandCoins className="w-4 h-4" />
          </span>
          Simplified Settle-Up Plan
        </h2>
        <span className="text-xs text-slate-400">Minimizes transactions</span>
      </div>

      {isAllSettled ? (
        <div className="py-6 text-center space-y-2">
          <div className="inline-flex p-3 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            All settled up!
          </h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Nobody owes anything. Perfect balance across everyone in the group.
          </p>
          <button
            onClick={triggerCelebration}
            className="mt-2 text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200"
          >
            <Sparkles className="w-3.5 h-3.5" /> Celebrate
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {settlePlan.map((step, idx) => (
            <div
              key={`${step.fromId}_${step.toId}_${idx}`}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition"
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 pr-2">
                <span className="font-semibold text-rose-600 truncate max-w-[100px] sm:max-w-[130px]">
                  {step.fromName}
                </span>
                <span className="text-slate-400 text-xs flex items-center gap-1">
                  pays <ArrowRight className="w-3 h-3 text-emerald-600" />
                </span>
                <span className="font-semibold text-emerald-700 truncate max-w-[100px] sm:max-w-[130px]">
                  {step.toName}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono font-bold text-sm text-slate-900">
                  {step.amountFormatted}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onPreFillSettlement({
                      fromMemberId: step.fromId,
                      toMemberId: step.toId,
                      amountPaise: step.amountPaise,
                      fromName: step.fromName,
                      toName: step.toName,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition active:scale-95"
                >
                  Settle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
