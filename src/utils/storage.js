/**
 * storage.js - LocalStorage persistence, Room management, and URL hash sync
 */
import LZString from 'lz-string';

const STORAGE_PREFIX = 'piltwise_room_';
const ROOM_LIST_KEY = 'piltwise_rooms_index';
const ACTIVE_ROOM_KEY = 'piltwise_active_room_code';

/**
 * Generate random 4-digit room code e.g. ROOM-4829
 */
export function generateRoomCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ROOM-${num}`;
}

/**
 * Generate a slug or unique ID for members
 */
export function generateMemberId(name) {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const rand = Math.random().toString(36).substring(2, 6);
  return `m_${clean || 'user'}_${rand}`;
}

/**
 * Default preset room for the user's group of 4
 */
export function createDefaultPresetRoom() {
  const now = new Date().toISOString();
  return {
    code: 'ROOM-4400',
    name: 'Mukund, Srinivas, Farhaan & Harshith',
    isPreset: true,
    createdAt: now,
    updatedAt: now,
    members: [
      { id: 'm_mukund', name: 'Mukund' },
      { id: 'm_srinivas', name: 'Srinivas' },
      { id: 'm_farhaan', name: 'Farhaan' },
      { id: 'm_harshith', name: 'Harshith' },
    ],
    entries: [
      {
        id: 'E001',
        type: 'expense',
        description: 'Weekend Villa Stay',
        category: 'Flat/Rent',
        date: new Date().toISOString().split('T')[0],
        amountPaise: 800000, // ₹8,000.00
        payerId: 'm_srinivas',
        splitMethod: 'equal',
        shares: {
          m_mukund: 200000,
          m_srinivas: 200000,
          m_farhaan: 200000,
          m_harshith: 200000,
        },
        isVoided: false,
        createdAt: now,
      },
      {
        id: 'E002',
        type: 'expense',
        description: 'Dinner & BBQ Grill',
        category: 'Food',
        date: new Date().toISOString().split('T')[0],
        amountPaise: 320000, // ₹3,200.00
        payerId: 'm_mukund',
        splitMethod: 'equal',
        shares: {
          m_mukund: 80000,
          m_srinivas: 80000,
          m_farhaan: 80000,
          m_harshith: 80000,
        },
        isVoided: false,
        createdAt: now,
      },
      {
        id: 'E003',
        type: 'expense',
        description: 'Fuel & Highway Tolls',
        category: 'Travel',
        date: new Date().toISOString().split('T')[0],
        amountPaise: 160000, // ₹1,600.00
        payerId: 'm_farhaan',
        splitMethod: 'equal',
        shares: {
          m_mukund: 40000,
          m_srinivas: 40000,
          m_farhaan: 40000,
          m_harshith: 40000,
        },
        isVoided: false,
        createdAt: now,
      },
    ],
    nextExpenseSeq: 4,
    nextSettlementSeq: 1,
  };
}

/**
 * Create a new custom room
 */
export function createNewRoom(name, memberNames = []) {
  const now = new Date().toISOString();
  const code = generateRoomCode();
  const members = (memberNames.length > 0 ? memberNames : ['Member 1', 'Member 2']).map((mName) => ({
    id: generateMemberId(mName),
    name: mName.trim(),
  }));

  return {
    code,
    name: name.trim() || `Split Group (${code})`,
    isPreset: false,
    createdAt: now,
    updatedAt: now,
    members,
    entries: [],
    nextExpenseSeq: 1,
    nextSettlementSeq: 1,
  };
}

/**
 * Save a room to localStorage and update rooms index
 */
export function saveRoom(room) {
  if (!room || !room.code) return;
  try {
    const updatedRoom = {
      ...room,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_PREFIX + room.code, JSON.stringify(updatedRoom));

    // Update rooms index
    const index = getRoomsList();
    const existingIdx = index.findIndex((r) => r.code === room.code);
    const roomMeta = {
      code: room.code,
      name: room.name,
      updatedAt: updatedRoom.updatedAt,
      memberCount: room.members.length,
      entryCount: room.entries.length,
    };
    if (existingIdx >= 0) {
      index[existingIdx] = roomMeta;
    } else {
      index.unshift(roomMeta);
    }
    localStorage.setItem(ROOM_LIST_KEY, JSON.stringify(index));
    localStorage.setItem(ACTIVE_ROOM_KEY, room.code);
  } catch (err) {
    console.error('Failed to save room to localStorage:', err);
  }
}

/**
 * Load a room by room code
 */
export function loadRoom(code) {
  if (!code) return null;
  try {
    const data = localStorage.getItem(STORAGE_PREFIX + code);
    if (data) {
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to load room:', err);
  }
  return null;
}

/**
 * Get list of all locally saved rooms
 */
export function getRoomsList() {
  try {
    const raw = localStorage.getItem(ROOM_LIST_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to parse rooms list:', err);
  }
  return [];
}

/**
 * Delete a room from localStorage
 */
export function deleteRoom(code) {
  try {
    localStorage.removeItem(STORAGE_PREFIX + code);
    const list = getRoomsList().filter((r) => r.code !== code);
    localStorage.setItem(ROOM_LIST_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to delete room:', err);
  }
}

/**
 * Get currently active room code from storage
 */
export function getActiveRoomCode() {
  return localStorage.getItem(ACTIVE_ROOM_KEY) || null;
}

/**
 * Set active room code in storage
 */
export function setActiveRoomCode(code) {
  if (code) {
    localStorage.setItem(ACTIVE_ROOM_KEY, code);
  }
}

/**
 * Encodes room state to URL hash
 */
export function encodeRoomToUrlHash(room) {
  if (!room) return '';
  try {
    // Only encode essential fields to keep URL compact
    const compactPayload = {
      c: room.code,
      n: room.name,
      m: room.members,
      e: room.entries,
      ne: room.nextExpenseSeq,
      ns: room.nextSettlementSeq,
    };
    const json = JSON.stringify(compactPayload);
    const compressed = LZString.compressToEncodedURIComponent(json);
    return `#room=${encodeURIComponent(room.code)}&data=${compressed}`;
  } catch (err) {
    console.error('Failed to encode room to URL hash:', err);
    return '';
  }
}

/**
 * Decodes room state from URL hash if present
 */
export function decodeRoomFromUrlHash() {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.includes('room=')) return null;

    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const code = params.get('room');
    const compressedData = params.get('data');

    if (compressedData) {
      const json = LZString.decompressFromEncodedURIComponent(compressedData);
      if (json) {
        const parsed = JSON.parse(json);
        return {
          code: parsed.c || code,
          name: parsed.n || `Room ${code}`,
          members: parsed.m || [],
          entries: parsed.e || [],
          nextExpenseSeq: parsed.ne || (parsed.e?.length + 1) || 1,
          nextSettlementSeq: parsed.ns || 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
    } else if (code) {
      // Try loading from localStorage
      return loadRoom(code);
    }
  } catch (err) {
    console.error('Failed to decode room from URL hash:', err);
  }
  return null;
}
