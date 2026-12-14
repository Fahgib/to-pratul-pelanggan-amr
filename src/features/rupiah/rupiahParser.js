function cleanNumericToken(token) {
  return String(token || '')
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .trim();
}

function formatRupiahFromToken(rawToken) {
  const cleaned = cleanNumericToken(rawToken);
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return { formatted: '', suspect: true, reason: 'Angka Rupiah kosong' };

  const formatted = Number(digits).toLocaleString('en-US');

  // Cek apakah pola pemisah ribuan dari OCR wajar (tiap grup setelah koma pertama = 3 digit)
  const hasSeparators = /[.,]/.test(cleaned);
  let suspect = false;
  let reason = '';

  if (hasSeparators) {
    const groups = cleaned.split(/[.,]/);
    const badGroup = groups.slice(1).some((g) => g.length !== 3);
    if (badGroup) {
      suspect = true;
      reason = `Pola pemisah mencurigakan (${rawToken})`;
    }
  }
  if (digits.length < 4) {
    suspect = true;
    reason = `Nilai terlalu kecil (${rawToken}), cek apakah bukan RP BK`;
  }

  return { formatted, suspect, reason };
}

export function parseRupiahTableText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results = [];

  for (const line of lines) {
    // Cari IDPEL 12 digit (aman meski ada karakter garis di kiri/kanan)
    const normalizedForId = line.replace(/^[^0-9]+/, '');
    const idMatch = normalizedForId.match(/(?<!\d)(\d{12})(?!\d)/);
    if (!idMatch) continue;

    const idpel = idMatch[1];

    // Cari BLTH (contoh: 2026-12 atau 2026/12) sebagai batas antara DAYA dan RUPIAH
    const blthMatch = line.match(/(20\d{2})\s*[-/]\s*(\d{2})(?!\s*[-/]\s*\d{2,4})/);
    let tailSegment = '';
    let usedBlthAnchor = false;

    if (blthMatch) {
      usedBlthAnchor = true;
      tailSegment = line.slice(blthMatch.index + blthMatch[0].length).trim();
    } else {
      tailSegment = line.slice(line.indexOf(idpel) + idpel.length).trim();
    }

    // 1. Deteksi Tanggal Lunas (contoh: 11-12-2026, 11/12/2026, 2026-12-11)
    let tglLunas = '';
    let segmentWithoutDate = tailSegment;

    const dateMatch =
      tailSegment.match(/(\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*20\d{2})/) ||
      tailSegment.match(/(20\d{2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{1,2})/);

    if (dateMatch) {
      tglLunas = dateMatch[1].replace(/\s+/g, '');
      segmentWithoutDate = tailSegment.slice(0, dateMatch.index).trim();
    }

    const lunas = Boolean(tglLunas);

    // 2. Ambil angka RUPIAH (hindari RP BK = 0 dan DAYA)
    const formattedNums = segmentWithoutDate.match(/\d{1,3}(?:[.,]\d{2,3})+/g) || [];
    let rupiahToken = '';

    if (formattedNums.length > 0) {
      // Ambil angka berformat ribuan paling kanan (sebelum TGL LUNAS)
      rupiahToken = formattedNums[formattedNums.length - 1];
    } else {
      // Fallback: angka polos >= 4 digit di bagian kanan
      const plainNums = segmentWithoutDate.match(/\b\d{4,12}\b/g) || [];
      if (plainNums.length > 0) {
        rupiahToken = plainNums[plainNums.length - 1];
      }
    }

    const parsedRp = formatRupiahFromToken(rupiahToken);
    let suspect = parsedRp.suspect;
    let suspectReason = parsedRp.reason;

    if (!usedBlthAnchor && !suspect) {
      suspect = true;
      suspectReason = 'Kolom BLTH tidak terbaca, pastikan bukan kolom DAYA';
    }

    results.push({
      _id: crypto.randomUUID(),
      idpel,
      rupiah: parsedRp.formatted,
      tglLunas,
      lunas,
      suspect,
      suspectReason,
      rawLine: line,
    });
  }

  return results;
}
