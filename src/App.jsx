import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import MemberBalanceCards from './components/MemberBalanceCards';
import AddExpensePanel from './components/AddExpensePanel';
import SettleUpPanel from './components/SettleUpPanel';
import LedgerHistory from './components/LedgerHistory';

// Modals
import RoomManagerModal from './components/RoomManagerModal';
import ShareQrModal from './components/ShareQrModal';
import QrScannerModal from './components/QrScannerModal';
import RecordPaymentModal from './components/RecordPaymentModal';
import ExportReportModal from './components/ExportReportModal';

// Utilities
import {
  calculateNetBalances,
  calculateSimplifiedSettleUp,
} from './utils/paiseMath';
import {
  loadRoom,
  saveRoom,
  getRoomsList,
  purgeLegacyPresetRoom,
  decodeRoomFromUrlHash,
  encodeRoomToUrlHash,
} from './utils/storage';
import { Users, Upload, ArrowRight } from 'lucide-react';

export default function App() {
  // Always purge any legacy mock preset rooms and start fresh unless a URL share hash is opened
  const [room, setRoom] = useState(() => {
    purgeLegacyPresetRoom();
    const fromHash = decodeRoomFromUrlHash();
    if (fromHash) {
      saveRoom(fromHash);
      return fromHash;
    }
    return null;
  });

  const [savedRooms, setSavedRooms] = useState(() => getRoomsList());

  // Modals state
  const [isRoomManagerOpen, setIsRoomManagerOpen] = useState(false);
  const [roomManagerInitialTab, setRoomManagerInitialTab] = useState('create');
  const [isShareQrOpen, setIsShareQrOpen] = useState(false);
  const [isScanQrOpen, setIsScanQrOpen] = useState(false);
  const [isExportReportOpen, setIsExportReportOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [preFillPaymentData, setPreFillPaymentData] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Sync state changes to localStorage and URL hash when inside a room
  useEffect(() => {
    if (room && room.code) {
      saveRoom(room);
      setSavedRooms(getRoomsList());
      const hash = encodeRoomToUrlHash(room);
      window.history.replaceState(null, '', hash || `#room=${room.code}`);
    }
  }, [room]);

  // Compute live net balances and simplified debt settlement plan
  const { balances } = useMemo(() => {
    if (!room) return { balances: [] };
    return calculateNetBalances(room.members || [], room.entries || []);
  }, [room]);

  const settlePlan = useMemo(() => {
    return calculateSimplifiedSettleUp(balances);
  }, [balances]);

  // Handler: Add New Expense
  const handleAddExpense = (expenseData) => {
    const nextSeq = room.nextExpenseSeq || (room.entries.length + 1);
    const newId = `E${String(nextSeq).padStart(3, '0')}`;

    const newEntry = {
      ...expenseData,
      id: newId,
      type: 'expense',
      isVoided: false,
      voidedAt: null,
      voidReason: null,
      createdAt: new Date().toISOString(),
    };

    setRoom((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
      nextExpenseSeq: nextSeq + 1,
      updatedAt: new Date().toISOString(),
    }));

    showToast(`Added expense ${newId}: ${expenseData.description}`);
  };

  // Handler: Record Payment / Settlement
  const handleRecordPayment = (paymentData) => {
    const nextSeq = room.nextSettlementSeq || 1;
    const newId = `S${String(nextSeq).padStart(3, '0')}`;

    const newEntry = {
      ...paymentData,
      id: newId,
      type: 'settlement',
      isVoided: false,
      voidedAt: null,
      voidReason: null,
      createdAt: new Date().toISOString(),
    };

    setRoom((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
      nextSettlementSeq: nextSeq + 1,
      updatedAt: new Date().toISOString(),
    }));

    showToast(`Recorded settlement ${newId}`);
  };

  // Handler: Void Entry
  const handleVoidEntry = (entryId, reason = '') => {
    setRoom((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => {
        if (e.id === entryId) {
          return {
            ...e,
            isVoided: true,
            voidedAt: new Date().toISOString(),
            voidReason: reason || 'Voided by user',
          };
        }
        return e;
      }),
      updatedAt: new Date().toISOString(),
    }));

    showToast(`Voided entry ${entryId}`);
  };

  // Handler: Select / Switch Room
  const handleSelectRoom = (roomOrCode) => {
    if (typeof roomOrCode === 'string') {
      const loaded = loadRoom(roomOrCode);
      if (loaded) {
        setRoom(loaded);
        showToast(`Opened room ${loaded.name}`);
      }
    } else if (roomOrCode && roomOrCode.code) {
      setRoom(roomOrCode);
      showToast(`Opened room ${roomOrCode.name}`);
    }
    setSavedRooms(getRoomsList());
  };

  // Handler: Leave current room to return to Welcome screen
  const handleLeaveRoom = () => {
    setRoom(null);
    setSavedRooms(getRoomsList());
    window.history.replaceState(null, '', window.location.pathname);
  };

  // Handler: QR Merge Success
  const handleMergeSuccess = (mergedRoom) => {
    setRoom(mergedRoom);
    showToast(`Successfully merged QR ledger!`);
  };

  // Pre-fill settlement modal from simplified plan
  const handlePreFillSettlement = (stepData) => {
    setPreFillPaymentData(stepData);
    setIsRecordPaymentOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-medium text-xs shadow-lg animate-in slide-in-from-bottom-2 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <Header
        room={room}
        onOpenRoomManager={() => {
          setRoomManagerInitialTab(savedRooms.length > 0 ? 'list' : 'create');
          setIsRoomManagerOpen(true);
        }}
        onLeaveRoom={handleLeaveRoom}
        onOpenShareQr={() => setIsShareQrOpen(true)}
        onOpenScanQr={() => setIsScanQrOpen(true)}
        onOpenExportReport={() => setIsExportReportOpen(true)}
        onOpenRecordPayment={() => {
          setPreFillPaymentData(null);
          setIsRecordPaymentOpen(true);
        }}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!room ? (
          <div className="max-w-xl mx-auto mt-6 space-y-6">
            {/* Clean White Onboarding Card */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-8 text-center shadow-sm space-y-6">
              <div className="inline-flex h-14 w-14 rounded-2xl bg-emerald-600 items-center justify-center shadow-sm text-white font-black text-2xl">
                P
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  PayUp<span className="text-emerald-600">Bro</span>
                </h2>
                <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Simple, zero-backend expense splitting. Create a fresh room for your group or upload a QR screenshot to load an existing room.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRoomManagerInitialTab('create');
                    setIsRoomManagerOpen(true);
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <Users className="w-4 h-4" />
                  <span>Create New Room</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsScanQrOpen(true)}
                  className="py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-300 shadow-sm transition flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Join / Load via QR</span>
                </button>
              </div>
            </div>

            {/* Saved Rooms on this device (only if user has created/loaded rooms previously) */}
            {savedRooms.length > 0 && (
              <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your Saved Rooms on This Device
                </h3>
                <div className="space-y-2">
                  {savedRooms.map((r) => (
                    <button
                      key={r.code}
                      onClick={() => handleSelectRoom(r.code)}
                      className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition group"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {r.name}
                        </div>
                        <div className="text-xs font-mono text-slate-500 mt-0.5">
                          {r.code} • {r.memberCount || 0} members • {r.entryCount || 0} entries
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0 transition" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Top: Member Net Balance Cards */}
            <MemberBalanceCards balances={balances} />

            {/* 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (5 cols): Add Expense Panel */}
              <div className="lg:col-span-5 space-y-6">
                <AddExpensePanel
                  members={room.members || []}
                  onAddExpense={handleAddExpense}
                />
              </div>

              {/* Right Column (7 cols): Settle-Up Plan & Ledger History */}
              <div className="lg:col-span-7 space-y-6">
                <SettleUpPanel
                  settlePlan={settlePlan}
                  onPreFillSettlement={handlePreFillSettlement}
                />

                <LedgerHistory
                  entries={room.entries || []}
                  members={room.members || []}
                  onVoidEntry={handleVoidEntry}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        <p>
          <strong className="text-slate-600">PayUpBro</strong> — Zero-Backend Expense Splitting with Exact Paise Math & QR Sync.
        </p>
      </footer>

      {/* Modals */}
      {isRoomManagerOpen && (
        <RoomManagerModal
          currentRoom={room}
          initialTab={roomManagerInitialTab}
          onSelectRoom={handleSelectRoom}
          onOpenLoadQr={() => setIsScanQrOpen(true)}
          onClose={() => {
            setIsRoomManagerOpen(false);
            setSavedRooms(getRoomsList());
          }}
        />
      )}

      {isShareQrOpen && room && (
        <ShareQrModal
          room={room}
          onClose={() => setIsShareQrOpen(false)}
        />
      )}

      {isScanQrOpen && (
        <QrScannerModal
          currentRoom={room}
          onMergeSuccess={handleMergeSuccess}
          onLoadRoom={handleSelectRoom}
          onClose={() => setIsScanQrOpen(false)}
        />
      )}

      {isRecordPaymentOpen && room && (
        <RecordPaymentModal
          members={room.members || []}
          preFillData={preFillPaymentData}
          onRecordPayment={handleRecordPayment}
          onClose={() => {
            setIsRecordPaymentOpen(false);
            setPreFillPaymentData(null);
          }}
        />
      )}

      {isExportReportOpen && room && (
        <ExportReportModal
          room={room}
          balances={balances}
          settlePlan={settlePlan}
          onClose={() => setIsExportReportOpen(false)}
        />
      )}
    </div>
  );
}
