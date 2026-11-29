import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Download,
  Check,
  X,
  Share2,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { generateQrChunks, createQrDataUrl, downloadDataUrl } from '../utils/qrEngine';
import { encodeRoomToUrlHash } from '../utils/storage';

export default function ShareQrModal({ room, onClose }) {
  const [chunks, setChunks] = useState([]);
  const [activeChunkIndex, setActiveChunkIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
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
    if (chunks.length > 0 && chunks[activeChunkIndex]) {
      setIsLoading(true);
      createQrDataUrl(chunks[activeChunkIndex].text, 450)
        .then((url) => {
          setQrDataUrl(url);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to generate QR Data URL:', err);
          setIsLoading(false);
        });
    }
  }, [chunks, activeChunkIndex]);

  const handleDownloadImage = () => {
    if (qrDataUrl) {
      const chunkSuffix = chunks.length > 1 ? `-part${activeChunkIndex + 1}-of-${chunks.length}` : '';
      downloadDataUrl(qrDataUrl, `payupbruh-${room.code}${chunkSuffix}.png`);
    }
  };

  const handleCopyLink = () => {
    const hash = encodeRoomToUrlHash(room);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const currentChunk = chunks[activeChunkIndex] || { index: 1, total: 1 };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Share Room QR Code
              </h3>
              <p className="text-xs text-slate-500">
                {room.name} ({room.code})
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
                Part {currentChunk.index} of {currentChunk.total} (Large Ledger)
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

        {/* QR Code Card */}
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col items-center justify-center min-h-[280px]">
          {isLoading ? (
            <div className="text-slate-500 text-xs animate-pulse">
              Generating High-Contrast QR Code...
            </div>
          ) : qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="PayUpBruh Room QR Code"
              className="w-64 h-64 object-contain rounded-lg bg-white p-2 border border-slate-200 shadow-xs"
            />
          ) : (
            <div className="text-rose-600 text-xs">Failed to render QR.</div>
          )}
          <span className="text-[11px] font-mono text-slate-500 mt-2.5 font-medium">
            Room Code: {room.code} • {room.entries.length} Entries
          </span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={!qrDataUrl}
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-300 transition flex items-center justify-center gap-1.5 active:scale-95"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">Copied Link!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-slate-500" />
                <span>Copy Share Link</span>
              </>
            )}
          </button>
        </div>

        <p className="text-[11px] text-slate-400 text-center leading-normal">
          Friends can upload a screenshot of this QR code to restore or merge expenses without any server!
        </p>
      </div>
    </div>
  );
}
