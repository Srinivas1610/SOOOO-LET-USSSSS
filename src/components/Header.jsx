import React from 'react';
import {
  QrCode,
  Upload,
  FileText,
  Users,
  PlusCircle,
  Copy,
  Check,
  LogOut,
} from 'lucide-react';

export default function Header({
  room,
  onOpenRoomManager,
  onLeaveRoom,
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
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
          {/* Logo & Active Room Badge */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => room && onLeaveRoom?.()}
                title={room ? 'Back to Home / Switch Room' : 'PayUpBruh'}
                className="h-10 w-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center shadow-sm text-white font-black text-xl tracking-tight transition"
              >
                P
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    PayUp<span className="text-emerald-600">Bruh</span>
                  </h1>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Zero Backend
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-500 font-medium truncate max-w-[180px] sm:max-w-xs">
                    {room?.name || 'No Saved Splits • Start Fresh'}
                  </span>
                  {room?.code && (
                    <button
                      onClick={handleCopyCode}
                      title="Click to copy Room Code"
                      className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
                    >
                      {room.code}
                      {copiedCode ? (
                        <Check className="w-3 h-3 text-emerald-600" />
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
                  className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                  title="Record Payment"
                >
                  <PlusCircle className="w-5 h-5" />
                </button>
                <button
                  onClick={onOpenShareQr}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition font-medium shadow-xs"
            >
              <Users className="w-4 h-4 text-emerald-600" />
              <span>New Split</span>
            </button>

            {/* Share QR */}
            {room && (
              <button
                onClick={onOpenShareQr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition font-medium shadow-xs"
              >
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span>Share QR</span>
              </button>
            )}

            {/* Upload & Merge/Load QR */}
            <button
              onClick={onOpenScanQr}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition font-medium shadow-xs"
            >
              <Upload className="w-4 h-4 text-teal-600" />
              <span>{room ? 'Merge QR' : 'Load QR'}</span>
            </button>

            {/* Export Report */}
            {room && (
              <button
                onClick={onOpenExportReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition font-medium shadow-xs"
              >
                <FileText className="w-4 h-4 text-amber-600" />
                <span>Export Report</span>
              </button>
            )}

            {/* Record Payment */}
            {room && (
              <button
                onClick={onOpenRecordPayment}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-sm active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Record Payment</span>
              </button>
            )}

            {/* Leave Room */}
            {room && (
              <button
                onClick={onLeaveRoom}
                title="Exit room to home screen"
                className="inline-flex items-center gap-1 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
