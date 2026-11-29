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
  createDefaultPresetRoom,
  getActiveRoomCode,
  decodeRoomFromUrlHash,
  encodeRoomToUrlHash,
} from './utils/storage';

export default function App() {
  // Initialize Room from URL Hash, LocalStorage, or Default Preset Room
  const [room, setRoom] = useState(() => {
    // 1. Try URL Hash first
    const fromHash = decodeRoomFromUrlHash();
    if (fromHash) {
      saveRoom(fromHash);
      return fromHash;
    }

    // 2. Try active room from localStorage
    const activeCode = getActiveRoomCode();
    if (activeCode) {
      const saved = loadRoom(activeCode);
      if (saved) return saved;
    }

    // 3. Fallback to default preset group (Mukund, Srinivas, Farhaan, Harshith)
    const preset = createDefaultPresetRoom();
    saveRoom(preset);
    return preset;
  });

  // Modals state
  const [isRoomManagerOpen, setIsRoomManagerOpen] = useState(false);
  const [isShareQrOpen, setIsShareQrOpen] = useState(false);
  const [isScanQrOpen, setIsScanQrOpen] = useState(false);
  const [isExportReportOpen, setIsExportReportOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [preFillPaymentData, setPreFillPaymentData] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Show ephemeral toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Sync state changes to localStorage and URL hash
  useEffect(() => {
    if (room && room.code) {
      saveRoom(room);
      const hash = encodeRoomToUrlHash(room);
      window.history.replaceState(null, '', hash || `#room=${room.code}`);
    }
  }, [room]);

  // Compute live net balances and simplified debt settlement plan
  const { balances, isInvariantValid } = useMemo(() => {
    return calculateNetBalances(room.members || [], room.entries || []);
  }, [room.members, room.entries]);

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
        showToast(`Switched to room ${loaded.name}`);
      }
    } else if (roomOrCode && roomOrCode.code) {
      setRoom(roomOrCode);
      showToast(`Switched to room ${roomOrCode.name}`);
    }
  };

  // Handler: QR Merge Success
  const handleMergeSuccess = (mergedRoom) => {
    setRoom(mergedRoom);
    showToast(`Successfully merged remote QR ledger!`);
  };

  // Pre-fill settlement modal from simplified plan
  const handlePreFillSettlement = (stepData) => {
    setPreFillPaymentData(stepData);
    setIsRecordPaymentOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-medium text-xs shadow-xl animate-in slide-in-from-bottom-2 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <Header
        room={room}
        onOpenRoomManager={() => setIsRoomManagerOpen(true)}
        onOpenShareQr={() => setIsShareQrOpen(true)}
        onOpenScanQr={() => setIsScanQrOpen(true)}
        onOpenExportReport={() => setIsExportReportOpen(true)}
        onOpenRecordPayment={() => {
          setPreFillPaymentData(null);
          setIsRecordPaymentOpen(true);
        }}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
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
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        <p>
          <strong>PayUpBro</strong> — Zero-Backend Expense Splitting with Exact Paise Math & QR Screenshot Sync.
        </p>
      </footer>

      {/* Modals */}
      {isRoomManagerOpen && (
        <RoomManagerModal
          currentRoom={room}
          onSelectRoom={handleSelectRoom}
          onClose={() => setIsRoomManagerOpen(false)}
        />
      )}

      {isShareQrOpen && (
        <ShareQrModal
          room={room}
          onClose={() => setIsShareQrOpen(false)}
        />
      )}

      {isScanQrOpen && (
        <QrScannerModal
          currentRoom={room}
          onMergeSuccess={handleMergeSuccess}
          onClose={() => setIsScanQrOpen(false)}
        />
      )}

      {isRecordPaymentOpen && (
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

      {isExportReportOpen && (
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
