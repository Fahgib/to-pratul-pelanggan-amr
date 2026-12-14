function fixDigitChars(token) {
  return String(token || '')
    .replace(/[OoQq]/g, '0')
    .replace(/[Il|!]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .trim();
}

function extractIdpelFromLine(line) {
  const firstTokens = line.split(/\s+/).slice(0, 3).join(' ');
  const fixedStart = fixDigitChars(firstTokens);

  // 1. Cek tepat 12 digit
  const exact = fixedStart.match(/(?<!\d)(\d{12})(?!\d)/);
  if (exact) return exact[1];

  // 2. Jika ada 13-14 digit (karena garis border terbaca '1'), cari pola IDPEL PLN (54...)
  const allDigits = fixedStart.match(/\d{12,15}/);
  if (allDigits) {
    const plnMatch = allDigits[0].match(/5\d{11}/);
    if (plnMatch) return plnMatch[0];
    return allDigits[0].slice(-12);
  }

  // 3. Cadangan: cek seluruh baris
  const anywhere = line.match(/\b(\d{12})\b/);
  return anywhere ? anywhere[1] : '';
}

function formatRupiahFromToken(rawToken) {
  const cleaned = fixDigitChars(rawToken);
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return { formatted: '', suspect: true, reason: 'Angka Rupiah kosong' };

  const formatted = Number(digits).toLocaleString('en-US');

  const hasSeparators = /[.,]/.test(cleaned);
  let suspect = false;
  let reason = '';

  if (hasSeparators) {
    const groups = cleaned.split(/[.,]/);
    const badGroup = groups.slice(1).some((g) => g.length !== 3);
    if (badGroup) {
      suspect = true;
      reason = `Pola koma/titik mencurigakan (${rawToken})`;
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
    const idpel = extractIdpelFromLine(line);
    if (!idpel) continue;

    // Cari BLTH (contoh: 2026-12) sebagai batas antara DAYA dan RUPIAH
    const blthMatch = line.match(/(20\d{2})\s*[-/.]\s*(\d{2})(?!\s*[-/.]\s*\d{2,4})/);
    let tailSegment = '';
    let usedBlthAnchor = false;

    if (blthMatch) {
      usedBlthAnchor = true;
      tailSegment = line.slice(blthMatch.index + blthMatch[0].length).trim();
    } else {
      const pos = line.indexOf(idpel.slice(0, 6));
      tailSegment = pos >= 0 ? line.slice(pos + 12).trim() : line;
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

    // 2. Ambil angka RUPIAH (angka berformat ribuan paling kanan sebelum TGL LUNAS)
    const formattedNums = segmentWithoutDate.match(/\d{1,3}(?:[.,]\d{2,3})+/g) || [];
    let rupiahToken = '';

    if (formattedNums.length > 0) {
      rupiahToken = formattedNums[formattedNums.length - 1];
    } else {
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
      suspectReason = 'Kolom BLTH tidak terbaca, pastikan angka sesuai kolom RUPIAH';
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
