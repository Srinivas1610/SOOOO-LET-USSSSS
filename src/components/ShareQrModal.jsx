import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Download,
  Check,
  X,
  Share2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  generateQrChunks,
  createLabeledQrCardDataUrl,
  downloadDataUrl,
} from '../utils/qrEngine';
import { formatPaise, formatIndianDate } from '../utils/paiseMath';
import { encodeRoomToUrlHash } from '../utils/storage';

export default function ShareQrModal({ room, onClose }) {
  const [chunks, setChunks] = useState([]);
  const [activeChunkIndex, setActiveChunkIndex] = useState(0);
  const [qrCardDataUrl, setQrCardDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedData, setCopiedData] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (room) {
      setIsLoading(true);
      const generatedChunks = generateQrChunks(room);
      setChunks(generatedChunks);
      setActiveChunkIndex(0);
    }
  }, [room]);

  useEffect(() => {
    if (chunks.length > 0 && chunks[activeChunkIndex] && room) {
      setIsLoading(true);
      const activeEntries = (room.entries || []).filter((e) => !e.isVoided);
      const totalSpendPaise = activeEntries
        .filter((e) => e.type === 'expense')
        .reduce((sum, e) => sum + (e.amountPaise || 0), 0);

      const chunk = chunks[activeChunkIndex];
      createLabeledQrCardDataUrl(chunk.text, {
        roomName: room.name,
        roomCode: room.code,
        members: (room.members || []).map((m) => m.name),
        entryCount: activeEntries.length,
        totalSpendFormatted: formatPaise(totalSpendPaise),
        dateFormatted: formatIndianDate(new Date()),
        partIndex: chunk.index,
        partTotal: chunk.total,
      })
        .then((url) => {
          setQrCardDataUrl(url);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to generate labeled QR Card:', err);
          setIsLoading(false);
        });
    }
  }, [chunks, activeChunkIndex, room]);

  const handleDownloadImage = () => {
    if (qrCardDataUrl) {
      const chunkSuffix = chunks.length > 1 ? `-part${activeChunkIndex + 1}-of-${chunks.length}` : '';
      const safeName = (room.name || 'split').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadDataUrl(qrCardDataUrl, `payupbruh-${safeName}-${room.code}${chunkSuffix}.png`);
    }
  };

  const handleCopyLink = () => {
    const hash = encodeRoomToUrlHash(room);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyQrData = () => {
    if (chunks.length > 0) {
      const allData = chunks.map((c) => c.text).join('\n');
      navigator.clipboard.writeText(allData);
      setCopiedData(true);
      setTimeout(() => setCopiedData(false), 2500);
    }
  };

  const currentChunk = chunks[activeChunkIndex] || { index: 1, total: 1 };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Share Split QR
              </h3>
              <p className="text-xs text-slate-500">
                Screenshot or download — group details are inside the image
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

        {/* Multi-chunk navigation */}
        {chunks.length > 1 && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <div className="flex items-center gap-1.5 font-medium">
              <Info className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                Part {currentChunk.index} of {currentChunk.total} (Large Split)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                disabled={activeChunkIndex === 0}
                onClick={() => setActiveChunkIndex((prev) => Math.max(0, prev - 1))}
                className="p-1 rounded bg-white border border-amber-200 disabled:opacity-40 hover:bg-amber-100 text-amber-900"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={activeChunkIndex === chunks.length - 1}
                onClick={() =>
                  setActiveChunkIndex((prev) => Math.min(chunks.length - 1, prev + 1))
                }
                className="p-1 rounded bg-white border border-amber-200 disabled:opacity-40 hover:bg-amber-100 text-amber-900"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Composite Labeled QR Card Image (Ready for Screenshot or Download) */}
        <div className="bg-slate-50 border border-slate-200 p-2 rounded-2xl flex flex-col items-center justify-center min-h-[300px]">
          {isLoading ? (
            <div className="text-slate-500 text-xs animate-pulse">
              Rendering Labeled QR Card...
            </div>
          ) : qrCardDataUrl ? (
            <img
              src={qrCardDataUrl}
              alt="PayUpBruh Labeled Split QR Card"
              className="w-full max-w-[360px] h-auto object-contain rounded-xl border border-slate-200 shadow-xs"
            />
          ) : (
            <div className="text-rose-600 text-xs">Failed to render QR.</div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={!qrCardDataUrl}
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Download QR Card (PNG)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyQrData}
              className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-300 transition flex items-center justify-center gap-1.5 active:scale-95"
            >
              {copiedData ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied Data!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy QR Data</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-300 transition flex items-center justify-center gap-1.5 active:scale-95"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied Link!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 text-center leading-normal">
          Send the QR image or copied data to friends — they can add their splits and send their QR back for you to merge!
        </p>
      </div>
    </div>
  );
}
