import React, { useState } from 'react';
import {
  Upload,
  QrCode,
  CheckCircle2,
  AlertCircle,
  FileImage,
  X,
  ArrowRight,
  Sparkles,
  Users,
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
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isDecoding, setIsDecoding] = useState(false);
  const [decodeResults, setDecodeResults] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [decodedRoom, setDecodedRoom] = useState(null);
  const [mergePreview, setMergePreview] = useState(null);

  // Handle file selection (single or multiple)
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setSelectedFiles(files);
    setIsDecoding(true);
    setErrorMsg('');
    setDecodedRoom(null);
    setMergePreview(null);

    try {
      // Decode each uploaded file using jsQR
      const results = [];
      const decodedStrings = [];

      for (const file of files) {
        const res = await decodeQrFromImageFile(file);
        results.push(res);
        if (res.success && res.data) {
          decodedStrings.push(res.data);
        }
      }

      setDecodeResults(results);

      if (decodedStrings.length === 0) {
        setErrorMsg('Could not detect any QR code in the uploaded image(s). Please make sure the screenshot is clear and not cropped.');
        setIsDecoding(false);
        return;
      }

      // Reassemble chunks
      const assembled = assembleQrPayload(decodedStrings);
      if (!assembled.success) {
        setErrorMsg(assembled.error || 'Failed to assemble QR payload.');
        setIsDecoding(false);
        return;
      }

      setDecodedRoom(assembled.room);

      // If a room is already active, generate merge preview against it
      if (currentRoom) {
        const preview = generateMergePreview(currentRoom, assembled.room);
        setMergePreview(preview);
      }
    } catch (err) {
      console.error('Error during QR decode:', err);
      setErrorMsg('Error processing images: ' + err.message);
    } finally {
      setIsDecoding(false);
    }
  };

  // Apply merge into current room
  const handleApplyMerge = () => {
    if (currentRoom && mergePreview && mergePreview.canMerge) {
      const mergedRoom = applyMerge(currentRoom, mergePreview);
      onMergeSuccess(mergedRoom);
      onClose();
    }
  };

  // Load decoded QR directly as active room
  const handleLoadAsRoom = () => {
    if (decodedRoom && onLoadRoom) {
      onLoadRoom(decodedRoom);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Upload & Merge QR Screenshot
              </h3>
              <p className="text-xs text-slate-400">
                In-browser QR screenshot decoder & deduplication
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload Dropzone */}
        {!decodedRoom && (
          <div className="space-y-4">
            <label className="border-2 border-dashed border-slate-700 hover:border-emerald-500/80 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-950/60 hover:bg-slate-950 transition group">
              <div className="p-3 rounded-full bg-slate-800 group-hover:bg-emerald-500/10 text-slate-400 group-hover:text-emerald-400 transition mb-3">
                <FileImage className="w-7 h-7" />
              </div>
              <span className="text-sm font-semibold text-slate-200 text-center">
                Select or drop QR screenshot(s)
              </span>
              <span className="text-xs text-slate-500 text-center mt-1">
                Supports PNG, JPG, WEBP. Select multiple files for chunked QR codes.
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {isDecoding && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-2 text-xs text-emerald-400 font-medium animate-pulse">
                <QrCode className="w-4 h-4 animate-spin" />
                <span>Decoding QR image in-browser...</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Merge Preview Screen */}
        {mergePreview && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-slate-800">
                <span>Incoming Room: {mergePreview.incomingRoomName}</span>
                <span className="font-mono text-emerald-400">
                  {mergePreview.incomingRoomCode}
                </span>
              </div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-emerald-400 font-mono">
                    +{mergePreview.newExpensesCount}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">New Expenses</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-teal-400 font-mono">
                    +{mergePreview.newSettlementsCount}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">New Payments</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-slate-400 font-mono">
                    {mergePreview.duplicateCount}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">Duplicates Skipped</div>
                </div>
              </div>

              {/* New Members Added */}
              {mergePreview.newMembersAdded.length > 0 && (
                <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0 text-indigo-400" />
                  <span>
                    New members identified: <strong>{mergePreview.newMembersAdded.join(', ')}</strong>
                  </span>
                </div>
              )}

              {/* Voided entries updated */}
              {mergePreview.voidedUpdatedCount > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                  Updated {mergePreview.voidedUpdatedCount} entry status to voided from remote ledger.
                </div>
              )}

              {/* Sample incoming new entries */}
              {mergePreview.newEntries.length > 0 && (
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1 text-xs">
                  <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">
                    New Items to Import:
                  </div>
                  {mergePreview.newEntries.slice(0, 5).map((e, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-900 text-slate-300 text-xs"
                    >
                      <span className="truncate mr-2">
                        {e.type === 'settlement' ? e.note || 'Settlement' : e.description}
                      </span>
                      <span className="font-mono text-emerald-400 shrink-0 font-semibold">
                        {formatPaise(e.amountPaise)}
                      </span>
                    </div>
                  ))}
                  {mergePreview.newEntries.length > 5 && (
                    <div className="text-[11px] text-slate-500 text-center">
                      + {mergePreview.newEntries.length - 5} more items
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Merge / Load Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setDecodedRoom(null);
                  setMergePreview(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Upload Different
              </button>
              {onLoadRoom && (
                <button
                  type="button"
                  onClick={handleLoadAsRoom}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 transition"
                >
                  Open as Separate Room
                </button>
              )}
              <button
                type="button"
                onClick={handleApplyMerge}
                disabled={!mergePreview.canMerge}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-md transition disabled:opacity-50"
              >
                Confirm & Apply Merge
              </button>
            </div>
          </div>
        )}

        {/* Fresh Load Preview (When no active room exists yet) */}
        {decodedRoom && !mergePreview && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-200 pb-2 border-b border-slate-800">
                <span>{decodedRoom.name}</span>
                <span className="font-mono text-emerald-400">{decodedRoom.code}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-emerald-400 font-mono">
                    {decodedRoom.members?.length || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">Members</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-teal-400 font-mono">
                    {decodedRoom.entries?.length || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">Entries</div>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                Members: <span className="text-slate-200 font-medium">{(decodedRoom.members || []).map((m) => m.name).join(', ')}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDecodedRoom(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Upload Different Image
              </button>
              <button
                type="button"
                onClick={handleLoadAsRoom}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-md transition"
              >
                Restore & Open Room
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
