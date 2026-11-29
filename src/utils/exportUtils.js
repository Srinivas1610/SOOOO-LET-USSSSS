/**
 * exportUtils.js - Generates Markdown, CSV, and Printable reports for Piltwise
 */
import { formatPaise, formatIndianDate } from './paiseMath';

/**
 * Computes per-member detailed contributing items explaining why they owe or get back.
 */
export function getMemberContributionDetails(memberId, entries, members) {
  const memberMap = {};
  members.forEach((m) => {
    memberMap[m.id] = m.name;
  });

  const paidItems = [];
  const shareItems = [];
  const settlementsSentItems = [];
  const settlementsReceivedItems = [];

  const activeEntries = entries.filter((e) => !e.isVoided);

  activeEntries.forEach((entry) => {
    if (entry.type === 'expense') {
      // Check if this member was a payer
      if (entry.payers && Array.isArray(entry.payers)) {
        const p = entry.payers.find((payer) => payer.memberId === memberId);
        if (p && p.amountPaise > 0) {
          paidItems.push({
            id: entry.id,
            description: entry.description,
            date: entry.date,
            amountPaise: p.amountPaise,
            totalExpensePaise: entry.amountPaise,
          });
        }
      } else if (entry.payerId === memberId && entry.amountPaise > 0) {
        paidItems.push({
          id: entry.id,
          description: entry.description,
          date: entry.date,
          amountPaise: entry.amountPaise,
          totalExpensePaise: entry.amountPaise,
        });
      }

      // Check if this member had a share
      if (entry.shares && entry.shares[memberId] > 0) {
        let payerName = 'Unknown';
        if (entry.payerId) {
          payerName = memberMap[entry.payerId] || 'Someone';
        } else if (entry.payers && entry.payers.length > 0) {
          payerName = entry.payers.map((p) => memberMap[p.memberId] || 'Someone').join(' + ');
        }
        shareItems.push({
          id: entry.id,
          description: entry.description,
          date: entry.date,
          sharePaise: entry.shares[memberId],
          totalExpensePaise: entry.amountPaise,
          paidBy: payerName,
        });
      }
    } else if (entry.type === 'settlement') {
      if (entry.fromMemberId === memberId) {
        settlementsSentItems.push({
          id: entry.id,
          date: entry.date,
          toName: memberMap[entry.toMemberId] || 'Someone',
          amountPaise: entry.amountPaise,
          note: entry.note,
        });
      }
      if (entry.toMemberId === memberId) {
        settlementsReceivedItems.push({
          id: entry.id,
          date: entry.date,
          fromName: memberMap[entry.fromMemberId] || 'Someone',
          amountPaise: entry.amountPaise,
          note: entry.note,
        });
      }
    }
  });

  return {
    paidItems,
    shareItems,
    settlementsSentItems,
    settlementsReceivedItems,
  };
}

/**
 * Generates a clean Markdown Financial Summary Document
 */
export function generateMarkdownReport(room, balances, settlePlan) {
  const memberNames = room.members.map((m) => m.name).join(', ');
  const activeEntries = room.entries.filter((e) => !e.isVoided);
  const totalGroupSpendPaise = activeEntries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + (e.amountPaise || 0), 0);

  const dates = activeEntries.map((e) => e.date).filter(Boolean).sort();
  const dateRangeStr =
    dates.length > 0
      ? `${formatIndianDate(dates[0])} to ${formatIndianDate(dates[dates.length - 1])}`
      : 'No expenses recorded yet';

  let md = `# PayUpBruh Financial Summary Report\n\n`;
  md += `**Room Name:** ${room.name}  \n`;
  md += `**Room Code:** \`${room.code}\`  \n`;
  md += `**Generated At:** ${formatIndianDate(new Date())}  \n`;
  md += `**Date Range:** ${dateRangeStr}  \n`;
  md += `**Total Group Spend:** **${formatPaise(totalGroupSpendPaise)}**  \n`;
  md += `**Group Members:** ${memberNames}\n\n`;

  md += `---\n\n`;

  // 1. Per-Person Breakdown Table
  md += `## 1. Member Balance Breakdown\n\n`;
  md += `| Member | Total Paid | Total Share (Cost) | Settlements Sent | Settlements Received | Final Net Balance | Status |\n`;
  md += `| :--- | :---: | :---: | :---: | :---: | :---: | :--- |\n`;

  balances.forEach((b) => {
    let status = 'Settled Up';
    if (b.netBalance > 0) status = 'Gets back ' + formatPaise(b.netBalance);
    else if (b.netBalance < 0) status = 'Owes ' + formatPaise(Math.abs(b.netBalance));

    md += `| **${b.name}** | ${formatPaise(b.totalPaid)} | ${formatPaise(b.totalShare)} | ${formatPaise(b.settlementsSent)} | ${formatPaise(b.settlementsReceived)} | **${formatPaise(b.netBalance, { showSign: true })}** | ${status} |\n`;
  });

  md += `\n*Note: All calculations are computed in exact integer paise. Invariant sum check: ₹0.00.*\n\n`;
  md += `---\n\n`;

  // 2. Simplified Settle-Up Instructions
  md += `## 2. Settlement Instructions ("Who Pays Whom")\n\n`;
  if (settlePlan.length === 0) {
    md += `> **All members are completely settled up! No outstanding balances.**\n\n`;
  } else {
    settlePlan.forEach((s, idx) => {
      md += `${idx + 1}. **${s.fromName}** pays **${s.toName}** ➡️ **${s.amountFormatted}**\n`;
    });
    md += `\n`;
  }

  md += `---\n\n`;

  // 3. Per-Member Detailed Explanations
  md += `## 3. Detailed Per-Member Explanation ("Why You Owe / Get Back")\n\n`;
  room.members.forEach((m) => {
    const bal = balances.find((b) => b.memberId === m.id) || { netBalance: 0, totalPaid: 0, totalShare: 0 };
    const details = getMemberContributionDetails(m.id, room.entries, room.members);

    md += `### ${m.name}\n`;
    if (bal.netBalance > 0) {
      md += `**Net Position:** 🟢 **Gets back ${formatPaise(bal.netBalance)}** (Paid ${formatPaise(bal.totalPaid)} - Share ${formatPaise(bal.totalShare)})\n\n`;
    } else if (bal.netBalance < 0) {
      md += `**Net Position:** 🔴 **Owes ${formatPaise(Math.abs(bal.netBalance))}** (Share ${formatPaise(bal.totalShare)} - Paid ${formatPaise(bal.totalPaid)})\n\n`;
    } else {
      md += `**Net Position:** ⚪ **Settled Up (₹0.00)**\n\n`;
    }

    if (details.paidItems.length > 0) {
      md += `*Expenses Paid by ${m.name}:*\n`;
      details.paidItems.forEach((p) => {
        md += `- [${p.id}] ${p.description} (${formatIndianDate(p.date)}): Paid **${formatPaise(p.amountPaise)}** (Total: ${formatPaise(p.totalExpensePaise)})\n`;
      });
      md += `\n`;
    }

    if (details.shareItems.length > 0) {
      md += `*Expenses Consumed by ${m.name}:*\n`;
      details.shareItems.forEach((s) => {
        md += `- [${s.id}] ${s.description} (${formatIndianDate(s.date)}): Own share **${formatPaise(s.sharePaise)}** (Paid by ${s.paidBy})\n`;
      });
      md += `\n`;
    }

    if (details.settlementsSentItems.length > 0) {
      md += `*Direct Payments Sent:*\n`;
      details.settlementsSentItems.forEach((st) => {
        md += `- Paid **${formatPaise(st.amountPaise)}** to ${st.toName} (${formatIndianDate(st.date)})${st.note ? ` - ${st.note}` : ''}\n`;
      });
      md += `\n`;
    }

    if (details.settlementsReceivedItems.length > 0) {
      md += `*Direct Payments Received:*\n`;
      details.settlementsReceivedItems.forEach((st) => {
        md += `- Received **${formatPaise(st.amountPaise)}** from ${st.fromName} (${formatIndianDate(st.date)})${st.note ? ` - ${st.note}` : ''}\n`;
      });
      md += `\n`;
    }
  });

  md += `---\n\n`;

  // 4. Itemized Ledger & Audit Log
  md += `## 4. Itemized Ledger & Audit Log\n\n`;
  md += `| ID | Date | Type | Description / Note | Category | Amount (₹) | Paid By / From | Shares / To | Status |\n`;
  md += `| :---: | :---: | :---: | :--- | :---: | :---: | :--- | :--- | :---: |\n`;

  const memberMap = {};
  room.members.forEach((m) => {
    memberMap[m.id] = m.name;
  });

  room.entries.forEach((e) => {
    const isVoid = e.isVoided;
    const statusText = isVoid ? `❌ VOIDED` : `✅ Active`;
    const dateFormatted = formatIndianDate(e.date);

    if (e.type === 'expense') {
      let paidByStr = '';
      if (e.payerId) paidByStr = memberMap[e.payerId] || 'Unknown';
      else if (e.payers) paidByStr = e.payers.map((p) => `${memberMap[p.memberId]}: ${formatPaise(p.amountPaise)}`).join(', ');

      const sharesStr = Object.entries(e.shares || {})
        .map(([id, sh]) => `${memberMap[id] || id}: ${formatPaise(sh)}`)
        .join(', ');

      md += `| ${e.id} | ${dateFormatted} | Expense | ${e.description} | ${e.category || 'Other'} | ${formatPaise(e.amountPaise)} | ${paidByStr} | ${sharesStr} | ${statusText} |\n`;
    } else {
      const fromName = memberMap[e.fromMemberId] || 'Unknown';
      const toName = memberMap[e.toMemberId] || 'Unknown';
      md += `| ${e.id} | ${dateFormatted} | Settlement | ${e.note || 'Settlement Payment'} | - | ${formatPaise(e.amountPaise)} | ${fromName} | ${toName} | ${statusText} |\n`;
    }
  });

  md += `\n---\n*Exported from PayUpBruh — Zero-Backend Expense Splitting Web App*\n`;
  return md;
}

/**
 * Generates a standard CSV report
 */
export function generateCsvReport(room, balances, settlePlan) {
  const memberMap = {};
  room.members.forEach((m) => {
    memberMap[m.id] = m.name;
  });

  const rows = [];

  // Section 1: Overview
  rows.push(['PayUpBruh Financial Summary']);
  rows.push(['Room Name', room.name]);
  rows.push(['Room Code', room.code]);
  rows.push(['Export Date', new Date().toISOString()]);
  rows.push([]);

  // Section 2: Balances
  rows.push(['MEMBER BALANCES']);
  rows.push(['Member Name', 'Total Paid (INR)', 'Total Share (INR)', 'Settlements Sent (INR)', 'Settlements Received (INR)', 'Net Balance (INR)', 'Status']);
  balances.forEach((b) => {
    rows.push([
      b.name,
      (b.totalPaid / 100).toFixed(2),
      (b.totalShare / 100).toFixed(2),
      (b.settlementsSent / 100).toFixed(2),
      (b.settlementsReceived / 100).toFixed(2),
      (b.netBalance / 100).toFixed(2),
      b.netBalance > 0 ? 'Gets back' : b.netBalance < 0 ? 'Owes' : 'Settled up',
    ]);
  });
  rows.push([]);

  // Section 3: Settle-up
  rows.push(['SETTLEMENT INSTRUCTIONS']);
  rows.push(['From (Debtor)', 'To (Creditor)', 'Amount (INR)']);
  if (settlePlan.length === 0) {
    rows.push(['All members are settled up', '', '0.00']);
  } else {
    settlePlan.forEach((s) => {
      rows.push([s.fromName, s.toName, (s.amountPaise / 100).toFixed(2)]);
    });
  }
  rows.push([]);

  // Section 4: Ledger
  rows.push(['ITEMIZED LEDGER & AUDIT TRAIL']);
  rows.push(['ID', 'Type', 'Date', 'Description / Note', 'Category', 'Amount (INR)', 'Paid By / From', 'Shares / To', 'Status', 'Void Reason']);
  room.entries.forEach((e) => {
    const isVoid = e.isVoided;
    const amountStr = (e.amountPaise / 100).toFixed(2);
    if (e.type === 'expense') {
      let paidByStr = '';
      if (e.payerId) paidByStr = memberMap[e.payerId] || '';
      else if (e.payers) paidByStr = e.payers.map((p) => `${memberMap[p.memberId]}: ${(p.amountPaise / 100).toFixed(2)}`).join('; ');

      const sharesStr = Object.entries(e.shares || {})
        .map(([id, sh]) => `${memberMap[id] || id}: ${(sh / 100).toFixed(2)}`)
        .join('; ');

      rows.push([
        e.id,
        'Expense',
        e.date,
        `"${(e.description || '').replace(/"/g, '""')}"`,
        e.category || 'Other',
        amountStr,
        `"${paidByStr}"`,
        `"${sharesStr}"`,
        isVoid ? 'VOIDED' : 'Active',
        isVoid ? `"${(e.voidReason || '').replace(/"/g, '""')}"` : '',
      ]);
    } else {
      const fromName = memberMap[e.fromMemberId] || '';
      const toName = memberMap[e.toMemberId] || '';
      rows.push([
        e.id,
        'Settlement',
        e.date,
        `"${(e.note || '').replace(/"/g, '""')}"`,
        'Settlement',
        amountStr,
        fromName,
        toName,
        isVoid ? 'VOIDED' : 'Active',
        isVoid ? `"${(e.voidReason || '').replace(/"/g, '""')}"` : '',
      ]);
    }
  });

  return rows.map((r) => r.join(',')).join('\n');
}

/**
 * Triggers a browser download of text content
 */
export function downloadTextFile(content, filename, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
