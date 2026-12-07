function normalize(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeMinus(str) {
  return String(str || '').replace(/[\u2212\u2013\u2014]/g, '-');
}

const KNOWN_LABELS = [
  'NO. KONTRAK',
  'ID PELANGGAN',
  'IDPEL',
  'NAMA',
  'ALAMAT',
  'TARIF/ DAYA/ PEMBEDA',
  'TARIF/DAYA/PEMBEDA',
  'TARIF / DAYA',
  'TARIF',
  'DAYA',
  'NPWP',
  'TANGGAL NYALA',
  'KOORDINAT X',
  'KOORDINAT Y',
  'INSTALATIR',
];

function isLabelLine(lineNorm) {
  return KNOWN_LABELS.some((lbl) => lineNorm.startsWith(lbl));
}

function extractByAliases(lines, aliases) {
  const sorted = [...aliases].map(normalize).sort((a, b) => b.length - a.length);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNorm = normalize(line);

    for (const alias of sorted) {
      if (lineNorm.startsWith(alias)) {
        const rest = line.slice(alias.length).trim();
        let val = rest.replace(/^[:;.\-]+\s*/, '').trim();

        if (!val && i + 1 < lines.length) {
          const nextLine = lines[i + 1];
          if (!isLabelLine(normalize(nextLine))) {
            val = nextLine.replace(/^[:;.\-]+\s*/, '').trim();
          }
        }
        if (val) return val;
      }
    }
  }
  return '';
}

function extractAllCoordsFromLine(line) {
  const cleaned = normalizeMinus(line);
  // Minimal 2 angka di belakang koma/titik agar tidak salah ambil angka biasa
  const matches = cleaned.match(/-?\d+[.,]\d{2,}/g);
  return matches ? matches.map((m) => m.replace(',', '.')) : [];
}

function extractCoordinates(lines) {
  const isCoordLabel = (lineNorm) =>
    lineNorm.startsWith('KOORDINAT X') ||
    lineNorm.startsWith('KOOR X') ||
    lineNorm.startsWith('KOORDINAT Y') ||
    lineNorm.startsWith('KOOR Y') ||
    lineNorm.startsWith('LATITUDE') ||
    lineNorm.startsWith('LONGITUDE') ||
    lineNorm.startsWith('LAT ') ||
    lineNorm.startsWith('LNG ');

  const startIdx = lines.findIndex((l) => isCoordLabel(normalize(l)));

  if (startIdx !== -1) {
    const foundCoords = [];

    // Baca baris KOORDINAT X/Y beserta baris-baris tepat di bawahnya (atasi salah cetak/bergeser)
    for (let i = startIdx; i < Math.min(lines.length, startIdx + 6); i++) {
      const line = lines[i];
      const lineNorm = normalize(line);

      if (i > startIdx && !isCoordLabel(lineNorm) && isLabelLine(lineNorm)) {
        break;
      }

      const coordsInLine = extractAllCoordsFromLine(line);
      foundCoords.push(...coordsInLine);
    }

    // Jika ada 2 koordinat (normal ataupun menumpuk di bawah Y): atas = X, bawah = Y
    if (foundCoords.length >= 2) {
      return {
        koordinat_x: foundCoords[0],
        koordinat_y: foundCoords[1],
      };
    }
  }

  // Fallback jika hanya 1 koordinat yang ada di dokumen
  const rawX = extractByAliases(lines, ['KOORDINAT X', 'KOOR X', 'LATITUDE', 'LAT']);
  const rawY = extractByAliases(lines, ['KOORDINAT Y', 'KOOR Y', 'LONGITUDE', 'LNG']);

  return {
    koordinat_x: extractAllCoordsFromLine(rawX)[0] || '',
    koordinat_y: extractAllCoordsFromLine(rawY)[0] || '',
  };
}

export function parseDilText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\t+/g, ' : ').trim())
    .filter(Boolean);

  // 1. IDPEL
  let idpel = extractByAliases(lines, ['ID PELANGGAN', 'IDPEL', 'ID PEL']);
  const idpelDigits = idpel.match(/\d{11,13}/);
  if (idpelDigits) {
    idpel = idpelDigits[0];
  } else {
    const fallbackId = String(rawText || '').match(/\b\d{12}\b/);
    idpel = fallbackId ? fallbackId[0] : '';
  }

  // 2. Tarif & Daya (pisahkan dari format "B2/197,000 /")
  let trf = '';
  let daya = '';
  const tarifDayaRaw = extractByAliases(lines, [
    'TARIF/ DAYA/ PEMBEDA',
    'TARIF/DAYA/PEMBEDA',
    'TARIF / DAYA / PEMBEDA',
    'TARIF / DAYA',
    'TARIF DAYA',
  ]);

  if (tarifDayaRaw) {
    const parts = tarifDayaRaw
      .split('/')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts[0]) trf = parts[0];
    if (parts[1]) daya = parts[1].replace(/[^\d]/g, '');
  }

  if (!trf) {
    const t = extractByAliases(lines, ['TARIF', 'TRF']);
    if (t) trf = t.split('/')[0].trim();
  }
  if (!daya) {
    const d = extractByAliases(lines, ['DAYA']);
    if (d) daya = d.replace(/[^\d]/g, '');
  }

  // 3. Nama & Alamat
  const nama = extractByAliases(lines, ['NAMA PELANGGAN', 'NAMA']);
  const alamat = extractByAliases(lines, ['ALAMAT PELANGGAN', 'ALAMAT']);

  // 4. Koordinat X & Y (mendukung anomali X kosong & Y menumpuk 2 baris)
  const { koordinat_x, koordinat_y } = extractCoordinates(lines);

  return {
    idpel,
    trf,
    daya,
    nama,
    alamat,
    rupiah: '-',
    koordinat_x,
    koordinat_y,
  };
}
