/**
 * storage.js - Ephemeral Room creation & URL/QR state encoding (no saved rooms in localStorage)
 */
import LZString from 'lz-string';

/**
 * Wipe any legacy saved rooms from localStorage so the app always starts clean
 */
export function purgeAllSavedRooms() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('piltwise_') || key.startsWith('payupbro_') || key.startsWith('payupbruh_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch (err) {
    // ignore
  }
}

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
    createdAt: now,
    updatedAt: now,
    members,
    entries: [],
    nextExpenseSeq: 1,
    nextSettlementSeq: 1,
  };
}

/**
 * Encodes room state to URL hash (used when copying a share link)
 */
export function encodeRoomToUrlHash(room) {
  if (!room) return '';
  try {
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
 * Decodes room state from URL hash if a share link is opened
 */
export function decodeRoomFromUrlHash() {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.includes('data=')) return null;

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
    }
  } catch (err) {
    console.error('Failed to decode room from URL hash:', err);
  }
  return null;
}
