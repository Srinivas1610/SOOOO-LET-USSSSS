import React, { useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Sparkles,
  X,
  Check,
  FolderOpen,
  ArrowRight,
} from 'lucide-react';
import {
  getRoomsList,
  createDefaultPresetRoom,
  createNewRoom,
  saveRoom,
  deleteRoom,
} from '../utils/storage';

export default function RoomManagerModal({
  currentRoom,
  onSelectRoom,
  onClose,
}) {
  const [rooms, setRooms] = useState(getRoomsList());
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'create'
  const [newRoomName, setNewRoomName] = useState('');
  const [newMembers, setNewMembers] = useState(['Mukund', 'Srinivas', 'Farhaan', 'Harshith']);
  const [memberInput, setMemberInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const refreshList = () => {
    setRooms(getRoomsList());
  };

  // 1-Click Load Preset Room
  const handleLoadPreset = () => {
    const preset = createDefaultPresetRoom();
    saveRoom(preset);
    onSelectRoom(preset);
    onClose();
  };

  // Add Member to custom room draft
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

  // Remove member from custom room draft
  const handleRemoveMember = (idx) => {
    if (newMembers.length <= 2) {
      setErrorMsg('A group requires at least 2 members.');
      return;
    }
    setNewMembers(newMembers.filter((_, i) => i !== idx));
    setErrorMsg('');
  };

  // Create & Save custom room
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

  // Delete saved room
  const handleDeleteRoom = (e, code) => {
    e.stopPropagation();
    if (window.confirm(`Delete room ${code} from this browser?`)) {
      deleteRoom(code);
      refreshList();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Rooms & Groups
              </h3>
              <p className="text-xs text-slate-400">
                Switch between groups or create a new room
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

        {/* 1-Click Preset Room Banner */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-teal-950/30 border border-emerald-500/30 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-emerald-300 font-semibold text-xs mb-0.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              1-Click Preset Group
            </div>
            <p className="text-xs text-slate-300 font-medium truncate">
              Mukund, Srinivas, Farhaan, Harshith
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadPreset}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition active:scale-95 shrink-0"
          >
            Load Group
          </button>
        </div>

        {/* Tabs: Switch vs Create */}
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'list'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Saved Rooms ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'create'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            + Create New Room
          </button>
        </div>

        {/* Tab 1: Saved Rooms List */}
        {activeTab === 'list' && (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {rooms.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                No saved rooms found on this device. Create one or load the preset!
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
                        ? 'bg-emerald-950/25 border-emerald-500/50 shadow-sm shadow-emerald-950/30'
                        : 'bg-slate-950/80 border-slate-800/90 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-100 truncate">
                          {r.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {r.code} • {r.memberCount || 0} members • {r.entryCount || 0} entries
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteRoom(e, r.code)}
                        title="Delete from this browser"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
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
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Room / Trip Name
              </label>
              <input
                type="text"
                required
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="e.g. Manali Vacation, Flat 302, Office Lunch"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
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
                  placeholder="Enter member name..."
                  className="flex-1 bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                >
                  Add
                </button>
              </div>

              {/* Member tags */}
              <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800 min-h-[50px] max-h-36 overflow-y-auto">
                {newMembers.map((m, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-200 text-xs border border-slate-700/60"
                  >
                    <span>{m}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(idx)}
                      className="text-slate-400 hover:text-rose-400 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-xs shadow-md transition"
            >
              Create & Launch Room
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
