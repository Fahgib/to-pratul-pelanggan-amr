import { createWorker, PSM } from 'tesseract.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar screenshot'));
    img.src = src;
  });
}

// Bersihkan garis merah, latar kuning, & garis kotak tabel tanpa memotong angka
async function preprocessTableImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(3, Math.max(2, 2600 / Math.max(img.width, 1)));
    const pad = 24;
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w + pad * 2;
    canvas.height = h + pad * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, pad, pad, w, h);

    const imageData = ctx.getImageData(pad, pad, w, h);
    const d = imageData.data;
    const gray = new Uint8Array(w * h);

    // 1. Ubah border merah & latar kuning/peach menjadi putih, pertahankan tinta teks halus
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];

      const isRedBorder = r > 120 && r - g > 45 && r - b > 45;
      const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

      if (isRedBorder || lum > 188) {
        gray[i] = 255;
      } else {
        gray[i] = lum;
      }
    }

    // 2. Deteksi garis vertikal tabel (garis menerus >= 30% tinggi gambar)
    const verticalCols = new Uint8Array(w);
    const minVRun = Math.floor(h * 0.3);
    for (let x = 0; x < w; x++) {
      let run = 0;
      let gap = 0;
      let maxRun = 0;
      for (let y = 0; y < h; y++) {
        if (gray[y * w + x] < 180) {
          run++;
          gap = 0;
          if (run > maxRun) maxRun = run;
        } else {
          gap++;
          if (gap > 3) run = 0;
        }
      }
      if (maxRun >= minVRun) verticalCols[x] = 1;
    }

    // 3. Deteksi garis horizontal tabel (garis menerus >= 35% lebar gambar)
    const horizontalRows = new Uint8Array(h);
    const minHRun = Math.floor(w * 0.35);
    for (let y = 0; y < h; y++) {
      let run = 0;
      let gap = 0;
      let maxRun = 0;
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        if (gray[rowOff + x] < 180) {
          run++;
          gap = 0;
          if (run > maxRun) maxRun = run;
        } else {
          gap++;
          if (gap > 3) run = 0;
        }
      }
      if (maxRun >= minHRun) horizontalRows[y] = 1;
    }

    // 4. Hapus garis tabel saja & perjelas kontras teks secara halus (anti-aliased)
    for (let y = 0; y < h; y++) {
      const isH = horizontalRows[y];
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = (rowOff + x) * 4;
        if (isH || verticalCols[x]) {
          d[idx] = 255;
          d[idx + 1] = 255;
          d[idx + 2] = 255;
        } else {
          const v = gray[rowOff + x];
          const boosted = v >= 185 ? 255 : Math.max(0, Math.min(255, Math.round((v - 35) * 1.45)));
          d[idx] = boosted;
          d[idx + 1] = boosted;
          d[idx + 2] = boosted;
        }
        d[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, pad, pad);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Gabungkan kata hasil OCR berdasarkan koordinat Y agar selalu urut per baris (kiri -> kanan)
function reconstructRowsFromBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  const words = [];
  for (const block of blocks) {
    for (const para of block.paragraphs || []) {
      for (const line of para.lines || []) {
        for (const w of line.words || []) {
          const text = String(w.text || '').trim();
          if (!text || !w.bbox) continue;
          const h = Math.max(1, w.bbox.y1 - w.bbox.y0);
          words.push({
            text,
            x0: w.bbox.x0,
            yc: (w.bbox.y0 + w.bbox.y1) / 2,
            h,
          });
        }
      }
    }
  }

  if (words.length === 0) return '';

  const heights = words.map((w) => w.h).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 24;
  const yTol = Math.max(10, medianH * 0.65);

  words.sort((a, b) => a.yc - b.yc);

  const rows = [];
  for (const w of words) {
    let row = rows.find((r) => Math.abs(r.yc - w.yc) <= yTol);
    if (!row) {
      row = { yc: w.yc, items: [] };
      rows.push(row);
    }
    row.items.push(w);
  }

  rows.sort((a, b) => a.yc - b.yc);
  return rows
    .map((r) =>
      r.items
        .sort((a, b) => a.x0 - b.x0)
        .map((i) => i.text)
        .join(' ')
    )
    .join('\n');
}

export async function extractRupiahTextFromImage(file, onProgress) {
  if (onProgress) onProgress(`Membersihkan garis tabel (${file.name})...`);
  const cleanedDataUrl = await preprocessTableImage(file);

  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (onProgress && m.status === 'recognizing text') {
        onProgress(`Membaca baris SS (${file.name}): ${Math.round(m.progress * 100)}%`);
      }
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });
    const { data } = await worker.recognize(cleanedDataUrl, {}, { blocks: true });
    const structured = reconstructRowsFromBlocks(data.blocks);
    return structured || data.text || '';
  } finally {
    await worker.terminate();
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
}

// Opsional: Mode Gemini Vision AI (akurasi angka mendekati 100%)
export async function extractRupiahWithGemini(file, apiKey, onProgress) {
  if (onProgress) onProgress(`Membaca SS dengan Gemini AI (${file.name})...`);
  const base64 = await fileToBase64(file);
  const mimeType = file.type || 'image/jpeg';

  const prompt = `Baca seluruh baris tabel tagihan listrik PLN di gambar ini dengan AKURASI 100%.
Untuk setiap baris data, ekstrak hanya 3 kolom:
1. "idpel": 12 digit angka dari kolom IDPEL (tanpa spasi/simbol)
2. "rupiah": angka dari kolom RUPIAH (bukan kolom DAYA, bukan RP BK), pertahankan format koma ribuan seperti "19,337,235"
3. "tglLunas": isi kolom TGL LUNAS jika ada tanggal (contoh "11-12-2026"), atau string kosong "" jika isinya "--" atau kosong.

Kembalikan HANYA JSON array murni tanpa penjelasan:
[{"idpel":"544100082879","rupiah":"19,337,235","tglLunas":""}]`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API gagal (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const json = await resp.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  const cleanedJson = rawText.replace(/```json|```/g, '').trim();
  const arr = JSON.parse(cleanedJson);

  if (!Array.isArray(arr)) return { items: [], rawText };

  const items = arr
    .map((row) => {
      const idpel = String(row.idpel || '').replace(/\D/g, '');
      const rpDigits = String(row.rupiah || '').replace(/\D/g, '');
      const rupiah = rpDigits ? Number(rpDigits).toLocaleString('en-US') : '';
      const tglRaw = String(row.tglLunas || '').trim();
      const tglLunas = /^[-–—\s]*$/.test(tglRaw) ? '' : tglRaw;
      return {
        _id: crypto.randomUUID(),
        idpel,
        rupiah,
        tglLunas,
        lunas: Boolean(tglLunas),
        suspect: !idpel || idpel.length !== 12 || !rupiah,
        suspectReason: !idpel || idpel.length !== 12 ? 'Cek panjang IDPEL' : '',
      };
    })
    .filter((it) => it.idpel);

  return { items, rawText };
}
