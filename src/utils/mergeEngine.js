/**
 * mergeEngine.js - Smart Merge Engine for combining room ledgers
 * 
 * Features:
 * 1. Content hashing for deduplication.
 * 2. Member reconciliation (matching by ID or name).
 * 3. Void status propagation (voiding is preserved).
 * 4. ID collision resolution with monotonic sequences.
 * 5. Full preview report generation before applying.
 */

/**
 * Creates a deterministic content hash string for an entry
 */
export function computeEntryHash(entry) {
  if (!entry) return '';

  if (entry.type === 'settlement') {
    return [
      'settlement',
      entry.amountPaise,
      entry.fromMemberId,
      entry.toMemberId,
      entry.date,
      (entry.note || '').trim().toLowerCase(),
    ].join('|');
  }

  // Expense
  const sharesSorted = Object.entries(entry.shares || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, val]) => `${id}:${val}`)
    .join(',');

  const payersSorted = Array.isArray(entry.payers)
    ? entry.payers
        .map((p) => `${p.memberId}:${p.amountPaise}`)
        .sort()
        .join(',')
    : `${entry.payerId}:${entry.amountPaise}`;

  return [
    'expense',
    (entry.description || '').trim().toLowerCase(),
    entry.amountPaise,
    entry.date,
    payersSorted,
    sharesSorted,
  ].join('|');
}

/**
 * Reconciles members between current room and incoming room.
 * Matches by existing ID, or by case-insensitive name.
 */
export function reconcileMembers(currentMembers, incomingMembers) {
  const mergedMembers = [...currentMembers];
  const memberIdMap = {}; // incomingId -> mergedId
  const newMembersAdded = [];

  const nameToCurrentId = {};
  currentMembers.forEach((m) => {
    nameToCurrentId[m.name.trim().toLowerCase()] = m.id;
    memberIdMap[m.id] = m.id;
  });

  incomingMembers.forEach((inMem) => {
    const normName = inMem.name.trim().toLowerCase();

    if (memberIdMap[inMem.id]) {
      // Direct ID match
      return;
    }

    if (nameToCurrentId[normName]) {
      // Name match
      memberIdMap[inMem.id] = nameToCurrentId[normName];
    } else {
      // Brand new member
      mergedMembers.push({
        id: inMem.id,
        name: inMem.name.trim(),
      });
      nameToCurrentId[normName] = inMem.id;
      memberIdMap[inMem.id] = inMem.id;
      newMembersAdded.push(inMem.name.trim());
    }
  });

  return {
    mergedMembers,
    memberIdMap,
    newMembersAdded,
  };
}

/**
 * Maps an incoming entry's member IDs to the reconciled member IDs
 */
function remapEntryMemberIds(entry, idMap) {
  const remapped = { ...entry };

  if (remapped.type === 'settlement') {
    remapped.fromMemberId = idMap[remapped.fromMemberId] || remapped.fromMemberId;
    remapped.toMemberId = idMap[remapped.toMemberId] || remapped.toMemberId;
  } else {
    // Expense
    if (remapped.payerId) {
      remapped.payerId = idMap[remapped.payerId] || remapped.payerId;
    }
    if (Array.isArray(remapped.payers)) {
      remapped.payers = remapped.payers.map((p) => ({
        ...p,
        memberId: idMap[p.memberId] || p.memberId,
      }));
    }
    if (remapped.shares && typeof remapped.shares === 'object') {
      const newShares = {};
      Object.entries(remapped.shares).forEach(([oldId, sharePaise]) => {
        const newId = idMap[oldId] || oldId;
        newShares[newId] = sharePaise;
      });
      remapped.shares = newShares;
    }
  }

  return remapped;
}

/**
 * Generates a preview diff of merging incomingRoom into currentRoom
 */
export function generateMergePreview(currentRoom, incomingRoom) {
  if (!incomingRoom) {
    return { error: 'No incoming room data to merge.' };
  }

  const { mergedMembers, memberIdMap, newMembersAdded } = reconcileMembers(
    currentRoom.members || [],
    incomingRoom.members || []
  );

  const existingEntriesById = new Map();
  const existingEntriesByHash = new Map();

  (currentRoom.entries || []).forEach((e) => {
    existingEntriesById.set(e.id, e);
    const hash = computeEntryHash(e);
    if (hash) existingEntriesByHash.set(hash, e);
  });

  let duplicateCount = 0;
  let voidedUpdatedCount = 0;
  const newEntriesToAdd = [];
  const modifiedEntries = [];

  let nextExpenseSeq = currentRoom.nextExpenseSeq || 1;
  let nextSettlementSeq = currentRoom.nextSettlementSeq || 1;

  // Process incoming entries
  (incomingRoom.entries || []).forEach((rawInEntry) => {
    const inEntry = remapEntryMemberIds(rawInEntry, memberIdMap);
    const inHash = computeEntryHash(inEntry);

    const matchById = existingEntriesById.get(inEntry.id);
    const matchByHash = existingEntriesByHash.get(inHash);
    const matchedEntry = matchById || matchByHash;

    if (matchedEntry) {
      // Entry already exists!
      if (!matchedEntry.isVoided && inEntry.isVoided) {
        // Incoming is voided, update existing
        voidedUpdatedCount++;
        modifiedEntries.push({
          id: matchedEntry.id,
          description: matchedEntry.description || 'Settlement',
          change: 'Marked as voided (from remote ledger)',
        });
      } else {
        duplicateCount++;
      }
    } else {
      // Brand new entry!
      // Assign unique ID in current room sequence if needed
      const isSettlement = inEntry.type === 'settlement';
      let entryId = inEntry.id;

      if (existingEntriesById.has(entryId)) {
        if (isSettlement) {
          entryId = `S${String(nextSettlementSeq).padStart(3, '0')}`;
          nextSettlementSeq++;
        } else {
          entryId = `E${String(nextExpenseSeq).padStart(3, '0')}`;
          nextExpenseSeq++;
        }
      } else {
        // Track sequence numbers
        if (isSettlement) {
          const num = parseInt(entryId.replace(/\D/g, ''), 10);
          if (!isNaN(num) && num >= nextSettlementSeq) nextSettlementSeq = num + 1;
        } else {
          const num = parseInt(entryId.replace(/\D/g, ''), 10);
          if (!isNaN(num) && num >= nextExpenseSeq) nextExpenseSeq = num + 1;
        }
      }

      const preparedEntry = {
        ...inEntry,
        id: entryId,
      };

      newEntriesToAdd.push(preparedEntry);
      // Track so subsequent incoming duplicates within the same batch get caught
      existingEntriesById.set(entryId, preparedEntry);
      existingEntriesByHash.set(inHash, preparedEntry);
    }
  });

  const newExpenses = newEntriesToAdd.filter((e) => e.type === 'expense');
  const newSettlements = newEntriesToAdd.filter((e) => e.type === 'settlement');

  return {
    canMerge: newEntriesToAdd.length > 0 || voidedUpdatedCount > 0 || newMembersAdded.length > 0,
    newExpensesCount: newExpenses.length,
    newSettlementsCount: newSettlements.length,
    duplicateCount,
    voidedUpdatedCount,
    newMembersAdded,
    newEntries: newEntriesToAdd,
    modifiedEntries,
    mergedMembers,
    nextExpenseSeq,
    nextSettlementSeq,
    incomingRoomName: incomingRoom.name,
    incomingRoomCode: incomingRoom.code,
  };
}

/**
 * Applies the merge preview into the final unified Room object
 */
export function applyMerge(currentRoom, preview) {
  if (!preview || !preview.canMerge) {
    return currentRoom;
  }

  // 1. Clone existing entries
  const finalEntries = currentRoom.entries.map((e) => {
    // Check if this entry had voided status updated
    const isModifiedToVoid = preview.modifiedEntries.some((m) => m.id === e.id);
    if (isModifiedToVoid) {
      return {
        ...e,
        isVoided: true,
        voidedAt: new Date().toISOString(),
        voidReason: 'Voided in merged remote ledger',
      };
    }
    return { ...e };
  });

  // 2. Append new entries
  finalEntries.push(...preview.newEntries);

  // 3. Sort chronologically by date, then createdAt
  finalEntries.sort((a, b) => {
    const dateComp = (a.date || '').localeCompare(b.date || '');
    if (dateComp !== 0) return dateComp;
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });

  return {
    ...currentRoom,
    members: preview.mergedMembers,
    entries: finalEntries,
    nextExpenseSeq: Math.max(currentRoom.nextExpenseSeq || 1, preview.nextExpenseSeq),
    nextSettlementSeq: Math.max(currentRoom.nextSettlementSeq || 1, preview.nextSettlementSeq),
    updatedAt: new Date().toISOString(),
  };
}
