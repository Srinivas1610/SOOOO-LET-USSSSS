import React from 'react';
import {
  Wallet,
  QrCode,
  Upload,
  FileText,
  Users,
  PlusCircle,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';

export default function Header({
  room,
  onOpenRoomManager,
  onOpenShareQr,
  onOpenScanQr,
  onOpenExportReport,
  onOpenRecordPayment,
}) {
  const [copiedCode, setCopiedCode] = React.useState(false);

  const handleCopyCode = () => {
    if (room?.code) {
      navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
          {/* Logo & Active Room Badge */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-white font-black text-xl tracking-tight">
                P
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-white">
                    PayUp<span className="text-emerald-400">Bro</span>
                  </h1>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Zero Backend
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-400 font-medium truncate max-w-[180px] sm:max-w-xs">
                    {room?.name || 'Fresh Start • No Active Room'}
                  </span>
                  {room?.code && (
                    <button
                      onClick={handleCopyCode}
                      title="Click to copy Room Code"
                      className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition"
                    >
                      {room.code}
                      {copiedCode ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action for mobile */}
            {room && (
              <div className="flex md:hidden items-center gap-1.5">
                <button
                  onClick={onOpenRecordPayment}
                  className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
                  title="Record Payment"
                >
                  <PlusCircle className="w-5 h-5" />
                </button>
                <button
                  onClick={onOpenShareQr}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  title="Share QR"
                >
                  <QrCode className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center flex-wrap gap-2 text-sm">
            {/* Switch / Create Room */}
            <button
              onClick={onOpenRoomManager}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition font-medium shadow-sm"
            >
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Rooms</span>
            </button>

            {/* Share QR */}
            {room && (
              <button
                onClick={onOpenShareQr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition font-medium shadow-sm"
              >
                <QrCode className="w-4 h-4 text-emerald-400" />
                <span>Share QR</span>
              </button>
            )}

            {/* Upload & Merge/Load QR */}
            <button
              onClick={onOpenScanQr}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition font-medium shadow-sm"
            >
              <Upload className="w-4 h-4 text-teal-400" />
              <span>{room ? 'Merge QR' : 'Load QR'}</span>
            </button>

            {/* Export Report */}
            {room && (
              <button
                onClick={onOpenExportReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition font-medium shadow-sm"
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Export Report</span>
              </button>
            )}

            {/* Record Payment */}
            {room && (
              <button
                onClick={onOpenRecordPayment}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition shadow-md shadow-emerald-900/30 active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Record Payment</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
