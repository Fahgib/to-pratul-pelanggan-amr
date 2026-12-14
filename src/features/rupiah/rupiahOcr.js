import Tesseract from 'tesseract.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar screenshot'));
    img.src = src;
  });
}

// Perbesar gambar, bersihkan warna kuning latar baris, dan hapus garis vertikal/horizontal tabel
async function preprocessTableImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(2.8, Math.max(2, 2600 / Math.max(img.width, 1)));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // 1. Konversi ke hitam-putih kontras tinggi (kuning pucat jadi putih murni)
    const isDark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 165) {
        isDark[i] = 1;
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
      } else {
        isDark[i] = 0;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
      }
      data[idx + 3] = 255;
    }

    // 2. Deteksi garis vertikal tabel (>38% tinggi gambar gelap) agar tidak terbaca sebagai angka '1'
    const verticalBorderCols = new Uint8Array(w);
    for (let x = 0; x < w; x++) {
      let darkCount = 0;
      for (let y = 0; y < h; y++) {
        if (isDark[y * w + x]) darkCount++;
      }
      if (darkCount > h * 0.38) {
        for (let dx = -1; dx <= 1; dx++) {
          if (x + dx >= 0 && x + dx < w) verticalBorderCols[x + dx] = 1;
        }
      }
    }

    // 3. Deteksi garis horizontal tabel (>45% lebar gambar gelap)
    const horizontalBorderRows = new Uint8Array(h);
    for (let y = 0; y < h; y++) {
      let darkCount = 0;
      const rowOffset = y * w;
      for (let x = 0; x < w; x++) {
        if (isDark[rowOffset + x]) darkCount++;
      }
      if (darkCount > w * 0.45) {
        for (let dy = -1; dy <= 1; dy++) {
          if (y + dy >= 0 && y + dy < h) horizontalBorderRows[y + dy] = 1;
        }
      }
    }

    // 4. Hapus garis tabel yang terdeteksi
    for (let y = 0; y < h; y++) {
      const isH = horizontalBorderRows[y];
      const rowOffset = y * w;
      for (let x = 0; x < w; x++) {
        if (isH || verticalBorderCols[x]) {
          const idx = (rowOffset + x) * 4;
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function extractRupiahTextFromImage(file, onProgress) {
  if (onProgress) onProgress(`Membersihkan garis tabel (${file.name})...`);
  const cleanedDataUrl = await preprocessTableImage(file);

  const result = await Tesseract.recognize(cleanedDataUrl, 'eng', {
    logger: (m) => {
      if (onProgress && m.status === 'recognizing text') {
        onProgress(`Membaca angka Rupiah (${file.name}): ${Math.round(m.progress * 100)}%`);
      }
    },
  });

  return result.data.text || '';
}
