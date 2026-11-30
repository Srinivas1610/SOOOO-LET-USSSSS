import React, { useState } from 'react';
import {
  Upload,
  QrCode,
  AlertCircle,
  FileImage,
  X,
  Users,
  ClipboardPaste,
} from 'lucide-react';
import { decodeQrFromImageFile, assembleQrPayload } from '../utils/qrEngine';
import { generateMergePreview, applyMerge } from '../utils/mergeEngine';
import { formatPaise } from '../utils/paiseMath';

export default function QrScannerModal({
  currentRoom,
  onMergeSuccess,
  onLoadRoom,
  onClose,
}) {
  const [inputMode, setInputMode] = useState('image'); // 'image' | 'paste'
  const [pastedText, setPastedText] = useState('');
  const [isDecoding, setIsDecoding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [decodedRoom, setDecodedRoom] = useState(null);
  const [mergePreview, setMergePreview] = useState(null);

  const processDecodedStrings = (decodedStrings) => {
    const assembled = assembleQrPayload(decodedStrings);
    if (!assembled.success) {
      setErrorMsg(assembled.error || 'Failed to read split data.');
      return;
    }

    setDecodedRoom(assembled.room);

    if (currentRoom) {
      const preview = generateMergePreview(currentRoom, assembled.room);
      setMergePreview(preview);
    }
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsDecoding(true);
    setErrorMsg('');
    setDecodedRoom(null);
    setMergePreview(null);

    try {
      const decodedStrings = [];

      for (const file of files) {
        const res = await decodeQrFromImageFile(file);
        if (res.success && res.data) {
          decodedStrings.push(res.data);
        }
      }

      if (decodedStrings.length === 0) {
        setErrorMsg('Could not detect any QR code in the uploaded image(s). Make sure the QR code is clear and not cropped.');
        setIsDecoding(false);
        return;
      }

      processDecodedStrings(decodedStrings);
    } catch (err) {
      console.error('Error during QR decode:', err);
      setErrorMsg('Error processing images: ' + err.message);
    } finally {
      setIsDecoding(false);
    }
  };

  const handlePasteSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setDecodedRoom(null);
    setMergePreview(null);

    const lines = pastedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setErrorMsg('Please paste QR data or a share link first.');
      return;
    }

    processDecodedStrings(lines);
  };

  const handleApplyMerge = () => {
    if (currentRoom && mergePreview && mergePreview.canMerge) {
      const mergedRoom = applyMerge(currentRoom, mergePreview);
      onMergeSuccess(mergedRoom);
      onClose();
    }
  };

  const handleLoadAsRoom = () => {
    if (decodedRoom && onLoadRoom) {
      onLoadRoom(decodedRoom);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {currentRoom ? 'Merge Split QR or Data' : 'Load Split from QR'}
              </h3>
              <p className="text-xs text-slate-500">
                Upload QR screenshot(s) or paste QR data sent by a friend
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

        {/* Input Mode Selector & Upload / Paste */}
        {!decodedRoom && (
          <div className="space-y-4">
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setInputMode('image');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  inputMode === 'image'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileImage className="w-3.5 h-3.5 text-emerald-600" />
                <span>Upload QR Image</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('paste');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  inputMode === 'paste'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600" />
                <span>Paste QR Data / Link</span>
              </button>
            </div>

            {inputMode === 'image' ? (
              <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-50 hover:bg-emerald-50/30 transition group">
                <div className="p-3 rounded-full bg-white border border-slate-200 group-hover:border-emerald-200 text-slate-400 group-hover:text-emerald-600 transition mb-3 shadow-2xs">
                  <FileImage className="w-7 h-7" />
                </div>
                <span className="text-sm font-semibold text-slate-800 text-center">
                  Select or drop QR screenshot(s)
                </span>
                <span className="text-xs text-slate-500 text-center mt-1">
                  Supports PNG, JPG, WEBP. Select multiple files for multi-part QRs.
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <form onSubmit={handlePasteSubmit} className="space-y-3">
                <textarea
                  rows={4}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste the PILTW:1/1:... QR data or the share link here..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition"
                >
                  Read Split Data
                </button>
              </form>
            )}

            {isDecoding && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-2 text-xs text-emerald-700 font-medium animate-pulse">
                <QrCode className="w-4 h-4 animate-spin" />
                <span>Decoding QR image in-browser...</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Merge Preview Screen */}
        {mergePreview && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 pb-2 border-b border-slate-200">
                <span>Incoming Split: {mergePreview.incomingRoomName}</span>
                <span className="font-mono text-emerald-700">
                  {mergePreview.incomingRoomCode}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="text-lg font-bold text-emerald-600 font-mono">
                    +{mergePreview.newExpensesCount}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">New Expenses</div>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="text-lg font-bold text-teal-600 font-mono">
                    +{mergePreview.newSettlementsCount}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">New Payments</div>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="text-lg font-bold text-slate-500 font-mono">
                    {mergePreview.duplicateCount}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">Duplicates Skipped</div>
                </div>
              </div>

              {mergePreview.newMembersAdded.length > 0 && (
                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0 text-indigo-600" />
                  <span>
                    New people identified: <strong>{mergePreview.newMembersAdded.join(', ')}</strong>
                  </span>
                </div>
              )}

              {mergePreview.voidedUpdatedCount > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  Updated {mergePreview.voidedUpdatedCount} entry status to voided from remote ledger.
                </div>
              )}

              {mergePreview.newEntries.length > 0 && (
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1 text-xs">
                  <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                    New Items to Merge:
                  </div>
                  {mergePreview.newEntries.slice(0, 5).map((e, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs"
                    >
                      <span className="truncate mr-2">
                        {e.type === 'settlement' ? e.note || 'Settlement' : e.description}
                      </span>
                      <span className="font-mono text-emerald-700 shrink-0 font-semibold">
                        {formatPaise(e.amountPaise)}
                      </span>
                    </div>
                  ))}
                  {mergePreview.newEntries.length > 5 && (
                    <div className="text-[11px] text-slate-400 text-center">
                      + {mergePreview.newEntries.length - 5} more items
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setDecodedRoom(null);
                  setMergePreview(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Try Another
              </button>
              {onLoadRoom && (
                <button
                  type="button"
                  onClick={handleLoadAsRoom}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-300 transition"
                >
                  Open as Separate Split
                </button>
              )}
              <button
                type="button"
                onClick={handleApplyMerge}
                disabled={!mergePreview.canMerge}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition disabled:opacity-50"
              >
                Confirm & Merge
              </button>
            </div>
          </div>
        )}

        {/* Fresh Load Preview (When no active split exists yet) */}
        {decodedRoom && !mergePreview && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900 pb-2 border-b border-slate-200">
                <span>{decodedRoom.name}</span>
                <span className="font-mono text-emerald-700">{decodedRoom.code}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="text-lg font-bold text-emerald-600 font-mono">
                    {decodedRoom.members?.length || 0}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">People</div>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="text-lg font-bold text-teal-600 font-mono">
                    {decodedRoom.entries?.length || 0}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">Entries</div>
                </div>
              </div>
              <div className="text-xs text-slate-500">
                People: <span className="text-slate-800 font-medium">{(decodedRoom.members || []).map((m) => m.name).join(', ')}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDecodedRoom(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Try Another
              </button>
              <button
                type="button"
                onClick={handleLoadAsRoom}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
              >
                Load & Open Split
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
