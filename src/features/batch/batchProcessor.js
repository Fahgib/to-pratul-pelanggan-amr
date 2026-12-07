import { DIL_FIELDS, ALLOWED_HEADERS } from '../../config/dilFields';
import { extractTextFromPDF } from '../extractor/pdfExtractor';
import { extractTextFromImage } from '../extractor/ocrExtractor';
import { parseDilText } from '../extractor/dilParser';

const CRITICAL_COLS = ['Idpel', 'Trf', 'Daya', 'Nama', 'X', 'Y'];

export async function processBatchFiles({
  files,
  sheetState,
  selectedKeys,
  onProgress,
}) {
  const rows = sheetState.rows.map((r) => ({ ...r, data: { ...r.data } }));
  let updated = 0;
  let added = 0;
  const warnings = [];
  const failed = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const prefix = `Memproses ${i + 1} / ${files.length}: ${file.name}`;
    if (onProgress) onProgress(prefix);

    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const rawText = isPdf
        ? await extractTextFromPDF(file, (msg) => onProgress && onProgress(`${prefix} — ${msg}`))
        : await extractTextFromImage(file, (msg) => onProgress && onProgress(`${prefix} — ${msg}`));

      const parsed = parseDilText(rawText);

      // Cadangan: ambil IDPEL 12 digit dari nama file jika tidak terbaca di isi dokumen
      if (!parsed.idpel) {
        const fnMatch = file.name.match(/\b\d{12}\b/);
        if (fnMatch) parsed.idpel = fnMatch[0];
      }

      if (!parsed.idpel && !parsed.nama) {
        failed.push({ fileName: file.name, reason: 'IDPEL dan Nama tidak ditemukan' });
        continue;
      }

      let targetIdx = -1;
      if (parsed.idpel) {
        targetIdx = rows.findIndex(
          (r) => String(r.data.Idpel || '').replace(/\D/g, '') === parsed.idpel
        );
      }

      let targetData;
      if (targetIdx !== -1) {
        targetData = { ...rows[targetIdx].data };
        updated++;
      } else {
        targetData = {};
        ALLOWED_HEADERS.forEach((h) => {
          targetData[h] = h === 'Rupiah' ? '-' : '';
        });
        const newRow = {
          _id: crypto.randomUUID(),
          _rowNum: rows.length + 1,
          _status: 'filled',
          data: targetData,
        };
        rows.push(newRow);
        targetIdx = rows.length - 1;
        added++;
      }

      for (const field of DIL_FIELDS) {
        if (!selectedKeys.includes(field.key)) continue;
        if (field.key === 'rupiah') {
          targetData.Rupiah = '-';
          continue;
        }
        const val = parsed[field.key];
        if (val) {
          targetData[field.label] = val;
        }
      }

      rows[targetIdx] = {
        ...rows[targetIdx],
        _status: 'filled',
        data: targetData,
      };

      const missing = CRITICAL_COLS.filter((col) => !String(targetData[col] || '').trim());
      if (missing.length > 0) {
        warnings.push({
          fileName: file.name,
          idpel: targetData.Idpel || '-',
          rowIndex: targetIdx,
          rowNum: rows[targetIdx]._rowNum,
          missing,
        });
      }
    } catch (err) {
      failed.push({ fileName: file.name, reason: err.message || 'Gagal membaca file' });
    }
  }

  return {
    nextState: { ...sheetState, rows },
    summary: {
      total: files.length,
      updated,
      added,
      warnings,
      failed,
    },
  };
}
