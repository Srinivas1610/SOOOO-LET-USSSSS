/**
 * qrEngine.js - QR code generation, chunking, downloading, and jsQR image decoding
 */
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import LZString from 'lz-string';

const QR_CHUNK_SIZE = 950; // Safe threshold for dense, mobile-readable QR codes
const PROTOCOL_HEADER = 'PILTW'; // Identifier for Piltwise QR codes

/**
 * Creates a normalized, compact representation of the room for QR storage
 */
export function prepareRoomForQr(room) {
  return {
    v: 1, // version
    c: room.code,
    n: room.name,
    m: room.members.map((m) => ({ id: m.id, n: m.name })),
    e: room.entries.map((entry) => ({
      id: entry.id,
      t: entry.type === 'settlement' ? 's' : 'e',
      d: entry.description || '',
      c: entry.category || 'Other',
      dt: entry.date,
      a: entry.amountPaise,
      p: entry.payerId || null,
      ps: entry.payers || null,
      sm: entry.splitMethod || 'equal',
      sh: entry.shares || {},
      fm: entry.fromMemberId || null,
      tm: entry.toMemberId || null,
      nt: entry.note || '',
      v: !!entry.isVoided,
      va: entry.voidedAt || null,
      vr: entry.voidReason || null,
      ts: entry.createdAt,
    })),
    ne: room.nextExpenseSeq || 1,
    ns: room.nextSettlementSeq || 1,
  };
}

/**
 * Reconstitutes the compact QR representation back to full room format
 */
export function parseCompactRoom(compact) {
  if (!compact || !compact.c) return null;
  return {
    code: compact.c,
    name: compact.n || `Room ${compact.c}`,
    members: (compact.m || []).map((m) => ({ id: m.id, name: m.n })),
    entries: (compact.e || []).map((e) => ({
      id: e.id,
      type: e.t === 's' ? 'settlement' : 'expense',
      description: e.d || '',
      category: e.c || 'Other',
      date: e.dt,
      amountPaise: e.a,
      payerId: e.p,
      payers: e.ps,
      splitMethod: e.sm,
      shares: e.sh || {},
      fromMemberId: e.fm,
      toMemberId: e.tm,
      note: e.nt || '',
      isVoided: !!e.v,
      voidedAt: e.va,
      voidReason: e.vr,
      createdAt: e.ts || new Date().toISOString(),
    })),
    nextExpenseSeq: compact.ne || 1,
    nextSettlementSeq: compact.ns || 1,
  };
}

/**
 * Compresses room into QR-ready string chunks
 * Format: PILTW:1/N:<compressedChunk>
 */
export function generateQrChunks(room) {
  const compact = prepareRoomForQr(room);
  const json = JSON.stringify(compact);
  const compressed = LZString.compressToBase64(json);

  // If compressed data fits in one chunk
  if (compressed.length <= QR_CHUNK_SIZE) {
    return [
      {
        index: 1,
        total: 1,
        text: `${PROTOCOL_HEADER}:1/1:${compressed}`,
        size: compressed.length,
      },
    ];
  }

  // Otherwise chunk it
  const numChunks = Math.ceil(compressed.length / QR_CHUNK_SIZE);
  const chunks = [];

  for (let i = 0; i < numChunks; i++) {
    const chunkData = compressed.substr(i * QR_CHUNK_SIZE, QR_CHUNK_SIZE);
    chunks.push({
      index: i + 1,
      total: numChunks,
      text: `${PROTOCOL_HEADER}:${i + 1}/${numChunks}:${chunkData}`,
      size: chunkData.length,
    });
  }

  return chunks;
}

/**
 * Renders QR text into a crisp Data URL (image/png)
 */
export async function createQrDataUrl(qrText, width = 450) {
  return QRCode.toDataURL(qrText, {
    width,
    margin: 3,
    color: {
      dark: '#020617',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'M',
  });
}

/**
 * Helper to wrap canvas text into multiple lines
 */
function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(' ');
  const lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Renders a human-readable, high-contrast QR card PNG containing:
 * - App name (PayUpBruh) + Split Code + Part (if chunked)
 * - Group Name
 * - Member Names
 * - Total Spend & Entry Count & Date
 * - Crisp QR code with generous white quiet zone for jsQR decoding
 */
export async function createLabeledQrCardDataUrl(qrText, meta = {}) {
  const {
    roomName = 'Unnamed Split',
    roomCode = 'ROOM-0000',
    members = [],
    entryCount = 0,
    totalSpendFormatted = '₹0.00',
    dateFormatted = '',
    partIndex = 1,
    partTotal = 1,
  } = meta;

  const qrSize = 380;
  const qrDataUrl = await createQrDataUrl(qrText, qrSize);

  return new Promise((resolve, reject) => {
    const qrImg = new Image();
    qrImg.onload = () => {
      const cardWidth = 560;
      const paddingX = 36;
      const contentWidth = cardWidth - paddingX * 2;

      const tempCanvas = document.createElement('canvas');
      const tCtx = tempCanvas.getContext('2d');

      // Measure wrapped title & members
      tCtx.font = 'bold 24px Inter, system-ui, -apple-system, sans-serif';
      const titleLines = wrapCanvasText(tCtx, roomName, contentWidth);

      const membersText = `People: ${members.join(', ') || 'None'}`;
      tCtx.font = '500 14px Inter, system-ui, -apple-system, sans-serif';
      const memberLines = wrapCanvasText(tCtx, membersText, contentWidth);

      const headerHeight = 68;
      const titleHeight = titleLines.length * 30;
      const membersHeight = memberLines.length * 20;
      const statsHeight = 46;
      const qrBoxHeight = qrSize + 24;
      const footerHeight = 48;

      const cardHeight =
        headerHeight + titleHeight + 10 + membersHeight + 16 + statsHeight + 16 + qrBoxHeight + footerHeight;

      const canvas = document.createElement('canvas');
      canvas.width = cardWidth;
      canvas.height = cardHeight;
      const ctx = canvas.getContext('2d');

      // 1. White Card Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cardWidth, cardHeight);

      // 2. Top Emerald Accent Bar
      ctx.fillStyle = '#059669';
      ctx.fillRect(0, 0, cardWidth, 8);

      // 3. Header Row: PayUpBruh + Code + Part
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 18px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText('PayUpBruh', paddingX, 44);

      const badgeText =
        partTotal > 1 ? `${roomCode}  •  Part ${partIndex}/${partTotal}` : roomCode;
      ctx.font = '600 13px monospace';
      const badgeWidth = ctx.measureText(badgeText).width + 20;
      const badgeX = cardWidth - paddingX - badgeWidth;

      ctx.fillStyle = '#ecfdf5';
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(badgeX, 24, badgeWidth, 26, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#047857';
      ctx.fillText(badgeText, badgeX + 10, 42);

      // 4. Group Name
      let y = headerHeight + 14;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px Inter, system-ui, -apple-system, sans-serif';
      titleLines.forEach((line) => {
        ctx.fillText(line, paddingX, y);
        y += 30;
      });

      // 5. Group Members
      y += 4;
      ctx.fillStyle = '#475569';
      ctx.font = '500 14px Inter, system-ui, -apple-system, sans-serif';
      memberLines.forEach((line) => {
        ctx.fillText(line, paddingX, y);
        y += 20;
      });

      // 6. Stats Pill Box
      y += 10;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(paddingX, y, contentWidth, 38, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '600 13px Inter, system-ui, -apple-system, sans-serif';
      const statsStr = `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'}   •   Total: ${totalSpendFormatted}${dateFormatted ? `   •   ${dateFormatted}` : ''}`;
      ctx.fillText(statsStr, paddingX + 14, y + 24);

      y += 52;

      // 7. Crisp QR Code centered with white quiet zone
      const qrX = (cardWidth - qrSize) / 2;
      ctx.fillStyle = '#ffffff';
      ctx.drawImage(qrImg, qrX, y, qrSize, qrSize);

      y += qrSize + 24;

      // 8. Footer Hint
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12px Inter, system-ui, -apple-system, sans-serif';
      const footerText = 'Upload screenshot at PayUpBruh to load or merge this split';
      const fWidth = ctx.measureText(footerText).width;
      ctx.fillText(footerText, (cardWidth - fWidth) / 2, y);

      resolve(canvas.toDataURL('image/png'));
    };
    qrImg.onerror = (err) => reject(err);
    qrImg.src = qrDataUrl;
  });
}

/**
 * Downloads a data URL as an image file
 */
export function downloadDataUrl(dataUrl, filename = 'payupbruh-room-qr.png') {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Decodes a QR code directly from an uploaded Image File or Blob using jsQR
 */
export function decodeQrFromImageFile(imageFile) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0, img.width, img.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            resolve({
              success: true,
              data: code.data,
              filename: imageFile.name,
            });
          } else {
            // Try with inversion in case screenshot has inverted background or dark mode
            const codeInverted = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'onlyInvert',
            });
            if (codeInverted && codeInverted.data) {
              resolve({
                success: true,
                data: codeInverted.data,
                filename: imageFile.name,
              });
            } else {
              resolve({
                success: false,
                error: 'No QR code could be detected in this image. Please ensure the QR code is clearly visible and not blurry.',
                filename: imageFile.name,
              });
            }
          }
        } catch (err) {
          resolve({
            success: false,
            error: err.message || 'Error processing image canvas',
            filename: imageFile.name,
          });
        }
      };

      img.onerror = () => {
        resolve({
          success: false,
          error: 'Failed to load image file.',
          filename: imageFile.name,
        });
      };

      img.src = e.target.result;
    };

    reader.onerror = () => {
      resolve({
        success: false,
        error: 'Error reading file.',
        filename: imageFile.name,
      });
    };

    reader.readAsDataURL(imageFile);
  });
}

/**
 * Parses decoded raw QR strings (handling single or multiple chunked uploads)
 * 
 * @param {Array<string>} qrStrings Decoded text strings from one or more QR images
 * @returns {{ success: boolean, room?: Object, error?: string, missingChunks?: number[] }}
 */
export function assembleQrPayload(qrStrings = []) {
  if (!qrStrings || qrStrings.length === 0) {
    return { success: false, error: 'No QR data provided.' };
  }

  // Parse each string
  const chunksByRoom = {};

  for (const str of qrStrings) {
    if (!str.startsWith(PROTOCOL_HEADER + ':')) {
      // Check if raw json or URL
      if (str.includes('#room=')) {
        try {
          const params = new URLSearchParams(str.split('#')[1]);
          const comp = params.get('data');
          if (comp) {
            const decomp = LZString.decompressFromEncodedURIComponent(comp);
            if (decomp) {
              const parsed = JSON.parse(decomp);
              return { success: true, room: parseCompactRoom({ c: parsed.c, n: parsed.n, m: parsed.m, e: parsed.e, ne: parsed.ne, ns: parsed.ns }) };
            }
          }
        } catch (e) {
          // ignore
        }
      }
      continue;
    }

    // Format: PILTW:idx/total:data
    const parts = str.split(':');
    if (parts.length < 3) continue;

    const [chunkInfo, ...dataParts] = parts.slice(1);
    const chunkData = dataParts.join(':');
    const [idxStr, totalStr] = chunkInfo.split('/');
    const idx = parseInt(idxStr, 10);
    const total = parseInt(totalStr, 10);

    const key = `room_group_${total}`;
    if (!chunksByRoom[key]) {
      chunksByRoom[key] = {
        total,
        chunks: {},
      };
    }
    chunksByRoom[key].chunks[idx] = chunkData;
  }

  // Find any complete group
  for (const groupKey of Object.keys(chunksByRoom)) {
    const group = chunksByRoom[groupKey];
    const receivedIndices = Object.keys(group.chunks).map(Number);

    if (receivedIndices.length === group.total) {
      // Reassemble in order
      let fullBase64 = '';
      for (let i = 1; i <= group.total; i++) {
        fullBase64 += group.chunks[i];
      }

      try {
        const json = LZString.decompressFromBase64(fullBase64);
        if (!json) {
          return { success: false, error: 'Decompression failed. Data may be corrupted.' };
        }
        const compact = JSON.parse(json);
        const room = parseCompactRoom(compact);
        return { success: true, room };
      } catch (err) {
        return { success: false, error: 'Failed to parse decompressed room data: ' + err.message };
      }
    } else {
      // Missing some chunks
      const missing = [];
      for (let i = 1; i <= group.total; i++) {
        if (!group.chunks[i]) missing.push(i);
      }
      return {
        success: false,
        error: `Multi-part QR detected (${receivedIndices.length} of ${group.total} parts uploaded). Missing parts: ${missing.join(', ')}. Please upload all QR chunk screenshots.`,
        missingChunks: missing,
      };
    }
  }

  return {
    success: false,
    error: 'The uploaded image does not appear to contain a valid PayUpBruh QR code.',
  };
}
