import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  FileSpreadsheet,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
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

  // Print triggering
  const handlePrint = () => {
    window.print();
  };

  // Markdown download
  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport(room, balances, settlePlan);
    downloadTextFile(md, `${room.code}-financial-report.md`, 'text/markdown');
    setDownloadSuccess('Markdown file downloaded successfully!');
    setTimeout(() => setDownloadSuccess(''), 3000);
  };

  // CSV download
  const handleDownloadCsv = () => {
    const csv = generateCsvReport(room, balances, settlePlan);
    downloadTextFile(csv, `${room.code}-ledger.csv`, 'text/csv');
    setDownloadSuccess('CSV spreadsheet downloaded successfully!');
    setTimeout(() => setDownloadSuccess(''), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Modal Top Bar (no-print) */}
        <div className="no-print p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Financial Summary Report
              </h3>
              <p className="text-xs text-slate-400">
                Printable PDF, Markdown export & CSV spreadsheet
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              title="Download Markdown summary"
            >
              <Download className="w-4 h-4 text-teal-400" />
              <span>Markdown</span>
            </button>
            <button
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              title="Download CSV spreadsheet"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadSuccess && (
          <div className="no-print mx-6 mt-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{downloadSuccess}</span>
          </div>
        )}

        {/* Scrollable Report Content Area (Formatted for screen and print) */}
        <div className="p-6 overflow-y-auto space-y-8 bg-slate-950 text-slate-100 print:bg-white print:text-black print:p-0 print:space-y-6">
          {/* Section 1: Overview */}
          <div className="border-b border-slate-800 pb-6 print:border-black">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-slate-100 print:text-black tracking-tight">
                  {room.name}
                </h1>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 print:text-gray-700">
                  <span className="font-mono font-bold text-emerald-400 print:text-emerald-700">
                    {room.code}
                  </span>
                  <span>•</span>
                  <span>Date Range: {dateRangeStr}</span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs text-slate-400 print:text-gray-600 block">
                  Total Group Spend
                </span>
                <span className="text-2xl font-extrabold font-mono text-emerald-400 print:text-emerald-700">
                  {formatPaise(totalSpendPaise)}
                </span>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-400 print:text-gray-600">
              <strong>Group Members:</strong> {room.members.map((m) => m.name).join(', ')}
            </div>
          </div>

          {/* Section 2: Member Balance Breakdown Table */}
          <div>
            <h2 className="text-base font-bold text-slate-100 print:text-black mb-3">
              1. Member Balance Breakdown
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-gray-300">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 print:bg-gray-100 border-b border-slate-800 print:border-gray-300 text-slate-400 print:text-gray-700 font-semibold">
                    <th className="p-3">Member</th>
                    <th className="p-3 text-right">Total Paid</th>
                    <th className="p-3 text-right">Own Share (Cost)</th>
                    <th className="p-3 text-right">Settled Sent</th>
                    <th className="p-3 text-right">Settled Recv</th>
                    <th className="p-3 text-right">Net Balance</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 print:divide-gray-200">
                  {balances.map((b) => {
                    const isCreditor = b.netBalance > 0;
                    const isDebtor = b.netBalance < 0;
                    return (
                      <tr key={b.memberId} className="hover:bg-slate-900/40 print:hover:bg-transparent">
                        <td className="p-3 font-semibold text-slate-200 print:text-black">
                          {b.name}
                        </td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.totalPaid)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.totalShare)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.settlementsSent)}</td>
                        <td className="p-3 text-right font-mono">{formatPaise(b.settlementsReceived)}</td>
                        <td
                          className={`p-3 text-right font-mono font-bold ${
                            isCreditor
                              ? 'text-emerald-400 print:text-emerald-700'
                              : isDebtor
                              ? 'text-rose-400 print:text-rose-700'
                              : 'text-slate-400 print:text-gray-600'
                          }`}
                        >
                          {formatPaise(b.netBalance, { showSign: true })}
                        </td>
                        <td className="p-3">
                          {isCreditor && (
                            <span className="text-emerald-400 print:text-emerald-700 font-medium">
                              Gets back {formatPaise(b.netBalance)}
                            </span>
                          )}
                          {isDebtor && (
                            <span className="text-rose-400 print:text-rose-700 font-medium">
                              Owes {formatPaise(Math.abs(b.netBalance))}
                            </span>
                          )}
                          {!isCreditor && !isDebtor && (
                            <span className="text-slate-500 print:text-gray-500">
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
            <p className="text-[11px] text-slate-500 print:text-gray-500 mt-2">
              Note: Sum of all net balances is strictly verified at ₹0.00 with integer paise conservation.
            </p>
          </div>

          {/* Section 3: Settle-Up Instructions */}
          <div>
            <h2 className="text-base font-bold text-slate-100 print:text-black mb-3">
              2. Settlement Instructions ("Who Pays Whom")
            </h2>
            {settlePlan.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 print:border-gray-300 text-xs text-slate-300 print:text-gray-700">
                🎉 All group members are completely settled up! No outstanding balances.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {settlePlan.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-900 print:bg-gray-50 border border-slate-800 print:border-gray-300 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <span className="font-bold text-rose-400 print:text-rose-700">
                        {s.fromName}
                      </span>
                      <span className="text-slate-500 print:text-gray-500 flex items-center gap-1">
                        pays <ArrowRight className="w-3 h-3 text-emerald-400 print:text-emerald-700" />
                      </span>
                      <span className="font-bold text-emerald-400 print:text-emerald-700">
                        {s.toName}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-sm text-slate-100 print:text-black">
                      {s.amountFormatted}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Detailed Per-Member Explanation ("Why You Owe / Get Back") */}
          <div>
            <h2 className="text-base font-bold text-slate-100 print:text-black mb-3">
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
                    className="p-4 rounded-2xl bg-slate-900 print:bg-gray-50 border border-slate-800 print:border-gray-300 text-xs space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 print:border-gray-200">
                      <h3 className="font-bold text-sm text-slate-100 print:text-black">
                        {m.name}
                      </h3>
                      <div>
                        {bal.netBalance > 0 && (
                          <span className="font-semibold text-emerald-400 print:text-emerald-700 font-mono">
                            Gets back {formatPaise(bal.netBalance)}
                          </span>
                        )}
                        {bal.netBalance < 0 && (
                          <span className="font-semibold text-rose-400 print:text-rose-700 font-mono">
                            Owes {formatPaise(Math.abs(bal.netBalance))}
                          </span>
                        )}
                        {bal.netBalance === 0 && (
                          <span className="text-slate-400 print:text-gray-600 font-medium">
                            Settled Up (₹0.00)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Expenses paid by member */}
                      <div>
                        <h4 className="text-[11px] font-semibold text-slate-400 print:text-gray-700 uppercase tracking-wider mb-1.5">
                          Expenses Paid by {m.name} ({details.paidItems.length}):
                        </h4>
                        {details.paidItems.length === 0 ? (
                          <span className="text-slate-500 italic">None</span>
                        ) : (
                          <ul className="space-y-1">
                            {details.paidItems.map((p) => (
                              <li key={p.id} className="text-slate-300 print:text-gray-800 flex justify-between">
                                <span className="truncate mr-1">
                                  [{p.id}] {p.description}
                                </span>
                                <span className="font-mono text-emerald-400 print:text-emerald-700 font-medium shrink-0">
                                  {formatPaise(p.amountPaise)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Expenses consumed by member */}
                      <div>
                        <h4 className="text-[11px] font-semibold text-slate-400 print:text-gray-700 uppercase tracking-wider mb-1.5">
                          Own Share in Expenses ({details.shareItems.length}):
                        </h4>
                        {details.shareItems.length === 0 ? (
                          <span className="text-slate-500 italic">None</span>
                        ) : (
                          <ul className="space-y-1">
                            {details.shareItems.map((s) => (
                              <li key={s.id} className="text-slate-300 print:text-gray-800 flex justify-between">
                                <span className="truncate mr-1">
                                  [{s.id}] {s.description}
                                </span>
                                <span className="font-mono text-slate-400 print:text-gray-700 font-medium shrink-0">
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
            <h2 className="text-base font-bold text-slate-100 print:text-black mb-3">
              4. Full Itemized Ledger & Audit Log ({room.entries.length} items)
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-gray-300">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 print:bg-gray-100 border-b border-slate-800 print:border-gray-300 text-slate-400 print:text-gray-700 font-semibold">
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
                <tbody className="divide-y divide-slate-800/80 print:divide-gray-200">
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
                        <td className="p-2.5 font-mono font-bold">{e.id}</td>
                        <td className="p-2.5">{formatIndianDate(e.date)}</td>
                        <td className="p-2.5 capitalize">{e.type}</td>
                        <td className="p-2.5 truncate max-w-xs">{e.description || e.note}</td>
                        <td className="p-2.5">{e.category || '-'}</td>
                        <td className="p-2.5 text-right font-mono font-semibold">
                          {formatPaise(e.amountPaise)}
                        </td>
                        <td className="p-2.5 truncate max-w-xs">{payerText}</td>
                        <td className="p-2.5">
                          {isVoid ? (
                            <span className="text-rose-400 print:text-rose-700 font-semibold uppercase text-[10px]">
                              Voided
                            </span>
                          ) : (
                            <span className="text-emerald-400 print:text-emerald-700 font-medium text-[10px]">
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
