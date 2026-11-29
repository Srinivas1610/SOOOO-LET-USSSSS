import React, { useState } from 'react';
import {
  Users,
  Trash2,
  QrCode,
  X,
  ArrowRight,
} from 'lucide-react';
import {
  getRoomsList,
  createNewRoom,
  saveRoom,
  deleteRoom,
} from '../utils/storage';

export default function RoomManagerModal({
  currentRoom,
  initialTab = 'list',
  onSelectRoom,
  onOpenLoadQr,
  onClose,
}) {
  const [rooms, setRooms] = useState(getRoomsList());
  const [activeTab, setActiveTab] = useState(
    rooms.length === 0 ? 'create' : initialTab
  );
  const [newRoomName, setNewRoomName] = useState('');
  const [newMembers, setNewMembers] = useState([]);
  const [memberInput, setMemberInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const refreshList = () => {
    setRooms(getRoomsList());
  };

  const handleAddMember = (e) => {
    e?.preventDefault();
    const clean = memberInput.trim();
    if (!clean) return;
    if (newMembers.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setErrorMsg(`"${clean}" is already in the member list.`);
      return;
    }
    setNewMembers([...newMembers, clean]);
    setMemberInput('');
    setErrorMsg('');
  };

  const handleRemoveMember = (idx) => {
    setNewMembers(newMembers.filter((_, i) => i !== idx));
    setErrorMsg('');
  };

  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (newMembers.length < 2) {
      setErrorMsg('Please add at least 2 members to create a room.');
      return;
    }
    const room = createNewRoom(newRoomName, newMembers);
    saveRoom(room);
    onSelectRoom(room);
    onClose();
  };

  const handleDeleteRoom = (e, code) => {
    e.stopPropagation();
    if (window.confirm(`Delete room ${code} from this browser?`)) {
      deleteRoom(code);
      refreshList();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Rooms & Groups
              </h3>
              <p className="text-xs text-slate-500">
                Create a new room or join via QR code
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

        {/* Load via QR Banner */}
        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-emerald-800 font-semibold text-xs mb-0.5">
              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
              Have an old QR code?
            </div>
            <p className="text-xs text-slate-600 truncate">
              Upload a QR screenshot to restore old data
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLoadQr?.();
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition active:scale-95 shrink-0"
          >
            Load QR
          </button>
        </div>

        {/* Tabs: Saved vs Create */}
        <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Saved Rooms ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'create'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            + Create New Room
          </button>
        </div>

        {/* Tab 1: Saved Rooms List */}
        {activeTab === 'list' && (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {rooms.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No saved rooms on this device. Create a new room or load via QR!
              </div>
            ) : (
              rooms.map((r) => {
                const isActive = r.code === currentRoom?.code;
                return (
                  <div
                    key={r.code}
                    onClick={() => {
                      onSelectRoom(r.code);
                      onClose();
                    }}
                    className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                      isActive
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900 truncate">
                          {r.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {r.code} • {r.memberCount || 0} members • {r.entryCount || 0} entries
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteRoom(e, r.code)}
                        title="Delete from this browser"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Create New Room */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Room / Trip Name
              </label>
              <input
                type="text"
                required
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="e.g. Goa Trip, Flat 302, Office Lunch"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Add Members ({newMembers.length})
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={memberInput}
                  onChange={(e) => setMemberInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMember();
                    }
                  }}
                  placeholder="Type a member name and press Add..."
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  Add
                </button>
              </div>

              {/* Member tags */}
              <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 rounded-xl border border-slate-200 min-h-[54px] max-h-36 overflow-y-auto">
                {newMembers.length === 0 ? (
                  <span className="text-xs text-slate-400 m-auto">
                    Add at least 2 people above
                  </span>
                ) : (
                  newMembers.map((m, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-800 text-xs font-medium border border-slate-200 shadow-2xs"
                    >
                      <span>{m}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(idx)}
                        className="text-slate-400 hover:text-rose-600 transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition"
            >
              Create & Launch Room
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
