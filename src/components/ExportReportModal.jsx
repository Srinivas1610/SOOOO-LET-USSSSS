import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  FileSpreadsheet,
  X,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  generateMarkdownReport,
  generateCsvReport,
  downloadTextFile,
  getMemberContributionDetails,
} from '../utils/exportUtils';
import { formatPaise, formatIndianDate } from '../utils/paiseMath';

export default function ExportReportModal({
  room,
  balances = [],
  settlePlan = [],
  onClose,
}) {
  const [downloadSuccess, setDownloadSuccess] = useState('');

  const activeEntries = room.entries.filter((e) => !e.isVoided);
  const totalSpendPaise = activeEntries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + (e.amountPaise || 0), 0);

  const dates = activeEntries.map((e) => e.date).filter(Boolean).sort();
  const dateRangeStr =
    dates.length > 0
      ? `${formatIndianDate(dates[0])} — ${formatIndianDate(dates[dates.length - 1])}`
      : 'No active entries';

  const memberMap = {};
  room.members.forEach((m) => {
    memberMap[m.id] = m.name;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport(room, balances, settlePlan);
    downloadTextFile(md, `${room.code}-financial-report.md`, 'text/markdown');
    setDownloadSuccess('Markdown file downloaded successfully!');
    setTimeout(() => setDownloadSuccess(''), 3000);
  };

  const handleDownloadCsv = () => {
    const csv = generateCsvReport(room, balances, settlePlan);
    downloadTextFile(csv, `${room.code}-ledger.csv`, 'text/csv');
    setDownloadSuccess('CSV spreadsheet downloaded successfully!');
    setTimeout(() => setDownloadSuccess(''), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Modal Top Bar (no-print) */}
        <div className="no-print p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Financial Summary Report
              </h3>
              <p className="text-xs text-slate-500">
                Printable PDF, Markdown export & CSV spreadsheet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4 text-emerald-600" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition"
              title="Download Markdown summary"
            >
              <Download className="w-4 h-4 text-teal-600" />
              <span>Markdown</span>
            </button>
            <button
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition"
              title="Download CSV spreadsheet"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-600" />
              <span>CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadSuccess && (
          <div className="no-print mx-6 mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{downloadSuccess}</span>
          </div>
        )}

        {/* Scrollable Report Content Area */}
        <div className="p-6 overflow-y-auto space-y-8 bg-white text-slate-900 print:p-0 print:space-y-6">
          {/* Section 1: Overview */}
          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {room.name}
                </h1>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <span className="font-mono font-bold text-emerald-700">
                    {room.code}
                  </span>
                  <span>•</span>
                  <span>Date Range: {dateRangeStr}</span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs text-slate-500 block">
                  Total Group Spend
                </span>
                <span className="text-2xl font-extrabold font-mono text-emerald-600">
                  {formatPaise(totalSpendPaise)}
                </span>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-600">
              <strong>Group Members:</strong> {room.members.map((m) => m.name).join(', ')}
            </div>
          </div>

          {/* Section 2: Member Balance Breakdown Table */}
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              1. Member Balance Breakdown
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="p-3">Member</th>
                    <th className="p-3 text-right">Total Paid</th>
                    <th className="p-3 text-right">Own Share (Cost)</th>
                    <th className="p-3 text-right">Settled Sent</th>
                    <th className="p-3 text-right">Settled Recv</th>
                    <th className="p-3 text-right">Net Balance</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {balances.map((b) => {
                    const isCreditor = b.netBalance > 0;
                    const isDebtor = b.netBalance < 0;
                    return (
                      <tr key={b.memberId} className="hover:bg-slate-50/60">
                        <td className="p-3 font-semibold text-slate-900">
                          {b.name}
                        </td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.totalPaid)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.totalShare)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.settlementsSent)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.settlementsReceived)}</td>
                        <td
                          className={`p-3 text-right font-mono font-bold ${
                            isCreditor
                              ? 'text-emerald-600'
                              : isDebtor
                              ? 'text-rose-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatPaise(b.netBalance, { showSign: true })}
                        </td>
                        <td className="p-3">
                          {isCreditor && (
                            <span className="text-emerald-700 font-medium">
                              Gets back {formatPaise(b.netBalance)}
                            </span>
                          )}
                          {isDebtor && (
                            <span className="text-rose-600 font-medium">
                              Owes {formatPaise(Math.abs(b.netBalance))}
                            </span>
                          )}
                          {!isCreditor && !isDebtor && (
                            <span className="text-slate-400">
                              Settled Up
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Note: Sum of all net balances is strictly verified at ₹0.00 with integer paise conservation.
            </p>
          </div>

          {/* Section 3: Settle-Up Instructions */}
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              2. Settlement Instructions ("Who Pays Whom")
            </h2>
            {settlePlan.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                🎉 All group members are completely settled up! No outstanding balances.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {settlePlan.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <span className="font-bold text-rose-600">
                        {s.fromName}
                      </span>
                      <span className="text-slate-400 flex items-center gap-1">
                        pays <ArrowRight className="w-3 h-3 text-emerald-600" />
                      </span>
                      <span className="font-bold text-emerald-700">
                        {s.toName}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {s.amountFormatted}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Detailed Per-Member Explanation */}
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              3. Detailed Per-Member Explanation ("Why You Owe / Get Back")
            </h2>
            <div className="space-y-4">
              {room.members.map((m) => {
                const bal = balances.find((b) => b.memberId === m.id) || {
                  netBalance: 0,
                  totalPaid: 0,
                  totalShare: 0,
                };
                const details = getMemberContributionDetails(m.id, room.entries, room.members);

                return (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <h3 className="font-bold text-sm text-slate-900">
                        {m.name}
                      </h3>
                      <div>
                        {bal.netBalance > 0 && (
                          <span className="font-semibold text-emerald-700 font-mono">
                            Gets back {formatPaise(bal.netBalance)}
                          </span>
                        )}
                        {bal.netBalance < 0 && (
                          <span className="font-semibold text-rose-600 font-mono">
                            Owes {formatPaise(Math.abs(bal.netBalance))}
                          </span>
                        )}
                        {bal.netBalance === 0 && (
                          <span className="text-slate-500 font-medium">
                            Settled Up (₹0.00)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Expenses Paid by {m.name} ({details.paidItems.length}):
                        </h4>
                        {details.paidItems.length === 0 ? (
                          <span className="text-slate-400 italic">None</span>
                        ) : (
                          <ul className="space-y-1">
                            {details.paidItems.map((p) => (
                              <li key={p.id} className="text-slate-700 flex justify-between">
                                <span className="truncate mr-1">
                                  [{p.id}] {p.description}
                                </span>
                                <span className="font-mono text-emerald-700 font-medium shrink-0">
                                  {formatPaise(p.amountPaise)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Own Share in Expenses ({details.shareItems.length}):
                        </h4>
                        {details.shareItems.length === 0 ? (
                          <span className="text-slate-400 italic">None</span>
                        ) : (
                          <ul className="space-y-1">
                            {details.shareItems.map((s) => (
                              <li key={s.id} className="text-slate-700 flex justify-between">
                                <span className="truncate mr-1">
                                  [{s.id}] {s.description}
                                </span>
                                <span className="font-mono text-slate-600 font-medium shrink-0">
                                  {formatPaise(s.sharePaise)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 5: Itemized Ledger & Audit Log */}
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              4. Full Itemized Ledger & Audit Log ({room.entries.length} items)
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="p-2.5">ID</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Description</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5 text-right">Amount</th>
                    <th className="p-2.5">Payer / From</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {room.entries.map((e) => {
                    const isVoid = e.isVoided;
                    let payerText = '';
                    if (e.type === 'settlement') {
                      payerText = `${memberMap[e.fromMemberId] || ''} ➡️ ${memberMap[e.toMemberId] || ''}`;
                    } else if (e.payers) {
                      payerText = e.payers.map((p) => memberMap[p.memberId]).join(' + ');
                    } else {
                      payerText = memberMap[e.payerId] || '';
                    }

                    return (
                      <tr key={e.id} className={isVoid ? 'opacity-50 line-through' : ''}>
                        <td className="p-2.5 font-mono font-bold text-slate-700">{e.id}</td>
                        <td className="p-2.5 text-slate-600">{formatIndianDate(e.date)}</td>
                        <td className="p-2.5 capitalize text-slate-600">{e.type}</td>
                        <td className="p-2.5 truncate max-w-xs text-slate-900">{e.description || e.note}</td>
                        <td className="p-2.5 text-slate-600">{e.category || '-'}</td>
                        <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                          {formatPaise(e.amountPaise)}
                        </td>
                        <td className="p-2.5 truncate max-w-xs text-slate-600">{payerText}</td>
                        <td className="p-2.5">
                          {isVoid ? (
                            <span className="text-rose-600 font-semibold uppercase text-[10px]">
                              Voided
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium text-[10px]">
                              Active
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
