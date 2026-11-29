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
    margin: 2,
    color: {
      dark: '#020617', // high contrast slate-950
      light: '#ffffff',
    },
    errorCorrectionLevel: 'M',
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
