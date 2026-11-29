/**
 * paiseMath.js - High-precision Integer Paise Arithmetic Engine for Piltwise
 * 
 * Rules:
 * 1. All monetary calculations are performed in integer paise (1 INR = 100 paise).
 * 2. Rounding rule: Round every share down (Math.floor) and distribute leftover
 *    paise 1 each by largest dropped fraction (breaking ties by member list order).
 * 3. Net balance: Total Paid - Own Shares + Settlements Sent - Settlements Received.
 * 4. Sum of all net balances invariant: strictly 0 paise.
 * 5. Simplified settlement plan: Greedy match largest debtor with largest creditor.
 */

/**
 * Converts a rupee string or number to integer paise without floating point error.
 * e.g., "100.5" -> 10050, 100.05 -> 10005, "0.1" -> 10
 */
export function toPaise(rupees) {
  if (rupees === null || rupees === undefined || rupees === '') return 0;
  if (typeof rupees === 'number') {
    return Math.round(rupees * 100);
  }
  const cleanStr = String(rupees).trim().replace(/,/g, '');
  if (!cleanStr || isNaN(Number(cleanStr))) return 0;

  const parts = cleanStr.split('.');
  const whole = parseInt(parts[0] || '0', 10);
  if (parts.length === 1) {
    return whole * 100;
  }
  // Fractional part: pad or slice to exactly 2 digits
  let fractionStr = parts[1] || '0';
  if (fractionStr.length === 1) fractionStr += '0';
  else if (fractionStr.length > 2) fractionStr = fractionStr.slice(0, 2);
  const fraction = parseInt(fractionStr, 10);

  return (whole >= 0 ? 1 : -1) * (Math.abs(whole) * 100 + fraction);
}

/**
 * Converts integer paise back to a float rupee value (for charts or calculations).
 */
export function toRupees(paise) {
  return (paise || 0) / 100;
}

/**
 * Formats integer paise to INR string (e.g., ₹1,250.50 or -₹320.00).
 * Supports Indian numbering system (lakhs, crores).
 */
export function formatPaise(paise, options = {}) {
  const {
    showSign = false,
    includeSymbol = true,
    alwaysShowPaise = true,
  } = options;

  const amountPaise = Number(paise) || 0;
  const isNegative = amountPaise < 0;
  const absPaise = Math.abs(amountPaise);
  const rupees = absPaise / 100;

  const formatter = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: alwaysShowPaise ? 2 : (absPaise % 100 === 0 ? 0 : 2),
    maximumFractionDigits: 2,
  });

  const formattedRupees = formatter.format(rupees);
  const symbol = includeSymbol ? '₹' : '';

  if (isNegative) {
    return `-${symbol}${formattedRupees}`;
  }
  if (showSign && amountPaise > 0) {
    return `+${symbol}${formattedRupees}`;
  }
  return `${symbol}${formattedRupees}`;
}

/**
 * Distributes leftover paise to members by largest dropped fraction.
 * 
 * @param {number} totalPaise Total expense amount in paise
 * @param {Array<{ id: string, exactIdeal: number, listIndex: number }>} items
 * @returns {Record<string, number>} Map of memberId -> paise share
 */
export function distributePaiseByDroppedFraction(totalPaise, items) {
  if (!items || items.length === 0 || totalPaise <= 0) return {};

  let distributedSum = 0;
  const candidateShares = items.map((item) => {
    const baseShare = Math.floor(item.exactIdeal);
    const droppedFraction = item.exactIdeal - baseShare;
    distributedSum += baseShare;
    return {
      id: item.id,
      baseShare,
      droppedFraction,
      listIndex: item.listIndex,
    };
  });

  let leftover = totalPaise - distributedSum;

  // Sort descending by dropped fraction; tie-break by original listIndex
  candidateShares.sort((a, b) => {
    if (Math.abs(b.droppedFraction - a.droppedFraction) > 1e-9) {
      return b.droppedFraction - a.droppedFraction;
    }
    return a.listIndex - b.listIndex;
  });

  const finalShares = {};
  for (let i = 0; i < candidateShares.length; i++) {
    const candidate = candidateShares[i];
    let share = candidate.baseShare;
    if (leftover > 0) {
      share += 1;
      leftover -= 1;
    }
    finalShares[candidate.id] = share;
  }

  return finalShares;
}

/**
 * Calculates equal split across selected participants.
 * Leftover paise distributed by member list order.
 */
export function calculateEqualSplit(totalPaise, selectedMemberIds, memberListOrder = []) {
  if (!selectedMemberIds || selectedMemberIds.length === 0 || totalPaise <= 0) {
    return {};
  }
  const n = selectedMemberIds.length;
  const idealPerPerson = totalPaise / n;

  const items = selectedMemberIds.map((id) => {
    const listIndex = memberListOrder.indexOf(id);
    return {
      id,
      exactIdeal: idealPerPerson,
      listIndex: listIndex === -1 ? 9999 : listIndex,
    };
  });

  return distributePaiseByDroppedFraction(totalPaise, items);
}

/**
 * Calculates percentage-based split.
 * percentages is a map: { [memberId]: number } (e.g. { "m1": 50, "m2": 50 })
 */
export function calculatePercentSplit(totalPaise, percentages, memberListOrder = []) {
  const memberIds = Object.keys(percentages).filter((id) => Number(percentages[id]) > 0);
  if (memberIds.length === 0 || totalPaise <= 0) return {};

  const items = memberIds.map((id) => {
    const pct = Number(percentages[id]) || 0;
    const exactIdeal = (totalPaise * pct) / 100;
    const listIndex = memberListOrder.indexOf(id);
    return {
      id,
      exactIdeal,
      listIndex: listIndex === -1 ? 9999 : listIndex,
    };
  });

  return distributePaiseByDroppedFraction(totalPaise, items);
}

/**
 * Calculates shares/weights split.
 * weights is a map: { [memberId]: number } (e.g. { "m1": 2, "m2": 1, "m3": 1 })
 */
export function calculateSharesSplit(totalPaise, weights, memberListOrder = []) {
  const memberIds = Object.keys(weights).filter((id) => Number(weights[id]) > 0);
  if (memberIds.length === 0 || totalPaise <= 0) return {};

  const totalWeight = memberIds.reduce((sum, id) => sum + (Number(weights[id]) || 0), 0);
  if (totalWeight <= 0) return {};

  const items = memberIds.map((id) => {
    const w = Number(weights[id]) || 0;
    const exactIdeal = (totalPaise * w) / totalWeight;
    const listIndex = memberListOrder.indexOf(id);
    return {
      id,
      exactIdeal,
      listIndex: listIndex === -1 ? 9999 : listIndex,
    };
  });

  return distributePaiseByDroppedFraction(totalPaise, items);
}

/**
 * Calculates full net balances for all members across all active entries.
 * 
 * Formula:
 * Net = Total Paid - Own Shares + Settlements Sent - Settlements Received
 * 
 * Invariant: Sum of all net balances is strictly 0 paise.
 */
export function calculateNetBalances(members = [], entries = []) {
  const balanceMap = {};

  // Initialize for all members
  members.forEach((m) => {
    balanceMap[m.id] = {
      memberId: m.id,
      name: m.name,
      totalPaid: 0,           // paise paid by this member for expenses
      totalShare: 0,          // paise consumed / owed by this member for expenses
      settlementsSent: 0,      // paise paid directly to settle debts
      settlementsReceived: 0,  // paise received from others settling debts
      netBalance: 0,          // net balance in paise (+ gets back, - owes)
      expenseCount: 0,        // number of expenses involved in
      settlementCount: 0,     // number of settlements involved in
    };
  });

  // Filter out voided entries
  const activeEntries = entries.filter((e) => !e.isVoided);

  activeEntries.forEach((entry) => {
    if (entry.type === 'expense') {
      // 1. Process Payers
      // Can be single payer: entry.payerId & entry.amountPaise
      // OR multi-payers: entry.payers = [{ memberId, amountPaise }]
      if (entry.payers && Array.isArray(entry.payers) && entry.payers.length > 0) {
        entry.payers.forEach((p) => {
          if (balanceMap[p.memberId]) {
            balanceMap[p.memberId].totalPaid += Number(p.amountPaise) || 0;
            balanceMap[p.memberId].expenseCount += 1;
          }
        });
      } else if (entry.payerId && balanceMap[entry.payerId]) {
        balanceMap[entry.payerId].totalPaid += Number(entry.amountPaise) || 0;
        balanceMap[entry.payerId].expenseCount += 1;
      }

      // 2. Process Shares (Own cost)
      if (entry.shares && typeof entry.shares === 'object') {
        Object.entries(entry.shares).forEach(([memberId, sharePaise]) => {
          if (balanceMap[memberId]) {
            balanceMap[memberId].totalShare += Number(sharePaise) || 0;
          }
        });
      }
    } else if (entry.type === 'settlement') {
      // Settlement: fromMemberId paid toMemberId amountPaise
      const { fromMemberId, toMemberId, amountPaise } = entry;
      const amt = Number(amountPaise) || 0;
      if (balanceMap[fromMemberId]) {
        balanceMap[fromMemberId].settlementsSent += amt;
        balanceMap[fromMemberId].settlementCount += 1;
      }
      if (balanceMap[toMemberId]) {
        balanceMap[toMemberId].settlementsReceived += amt;
        balanceMap[toMemberId].settlementCount += 1;
      }
    }
  });

  // Calculate Net Balances
  let sumCheck = 0;
  Object.values(balanceMap).forEach((b) => {
    b.netBalance = b.totalPaid - b.totalShare + b.settlementsSent - b.settlementsReceived;
    sumCheck += b.netBalance;
  });

  return {
    balances: Object.values(balanceMap),
    balanceMap,
    isInvariantValid: sumCheck === 0,
    residualPaise: sumCheck,
  };
}

/**
 * Computes the optimal simplified debt settlement plan using a greedy algorithm.
 * Repeatedly matches the largest debtor with the largest creditor.
 * 
 * @param {Array<Object>} balances From calculateNetBalances
 * @returns {Array<{ fromId: string, fromName: string, toId: string, toName: string, amountPaise: number, amountFormatted: string }>}
 */
export function calculateSimplifiedSettleUp(balances = []) {
  // Separate into debtors (netBalance < 0) and creditors (netBalance > 0)
  const debtors = [];
  const creditors = [];

  balances.forEach((b) => {
    if (b.netBalance < 0) {
      debtors.push({
        id: b.memberId,
        name: b.name,
        amount: Math.abs(b.netBalance), // positive debt in paise
      });
    } else if (b.netBalance > 0) {
      creditors.push({
        id: b.memberId,
        name: b.name,
        amount: b.netBalance, // positive credit in paise
      });
    }
  });

  // Sort descending by amount
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];

    const settlePaise = Math.min(debtor.amount, creditor.amount);

    if (settlePaise > 0) {
      transactions.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amountPaise: settlePaise,
        amountFormatted: formatPaise(settlePaise),
      });

      debtor.amount -= settlePaise;
      creditor.amount -= settlePaise;
    }

    if (debtor.amount === 0) dIdx++;
    if (creditor.amount === 0) cIdx++;
  }

  return transactions;
}

/**
 * Formats date into "DD MMM YYYY" in Asia/Kolkata timezone.
 */
export function formatIndianDate(dateStringOrTimestamp) {
  if (!dateStringOrTimestamp) return '';
  const date = new Date(dateStringOrTimestamp);
  if (isNaN(date.getTime())) return String(dateStringOrTimestamp);

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

/**
 * Returns today's ISO date string (YYYY-MM-DD) in Asia/Kolkata timezone for input[type="date"]
 */
export function getTodayDateString() {
  const now = new Date();
  // Get date parts in Asia/Kolkata
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}
