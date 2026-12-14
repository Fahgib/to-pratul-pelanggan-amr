import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { DIL_FIELDS, ALLOWED_HEADERS, findMatchingHeader, normalizeHeader } from '../../config/dilFields';

const IDPEL_ALIASES = ['IDPEL', 'ID PELANGGAN', 'ID_PEL', 'ID PEL', 'NO PELANGGAN'];

function detectHeaderRowIndex(aoa) {
  const limit = Math.min(aoa.length, 15);
  for (let i = 0; i < limit; i++) {
    const row = aoa[i] || [];
    const hasIdpel = row.some((cell) => {
      const n = normalizeHeader(cell);
      return IDPEL_ALIASES.some((a) => n === normalizeHeader(a) || n.includes('IDPEL'));
    });
    if (hasIdpel) return i;
  }
  for (let i = 0; i < limit; i++) {
    const nonEmpty = (aoa[i] || []).filter((c) => String(c ?? '').trim() !== '').length;
    if (nonEmpty >= 2) return i;
  }
  return 0;
}

function isGreenArgb(argb) {
  if (!argb || typeof argb !== 'string' || argb.length < 6) return false;
  const hex = argb.slice(-6);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return g > r + 20 && g > b + 15 && g >= 120;
}

async function detectGreenRowsFromXlsx(arrayBuffer, headerRowIndex) {
  const greenRows = new Set();
  try {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return greenRows;

    const startExcelRow = headerRowIndex + 2; // ExcelJS 1-indexed
    ws.eachRow((row, rowNumber) => {
      if (rowNumber < startExcelRow) return;
      let greenCellCount = 0;
      row.eachCell({ includeEmpty: false }, (cell) => {
        const fg = cell.fill?.fgColor?.argb || cell.fill?.bgColor?.argb;
        if (isGreenArgb(fg)) greenCellCount++;
      });
      if (greenCellCount >= 1) {
        greenRows.add(rowNumber - startExcelRow);
      }
    });
  } catch {
    // Abaikan jika bukan .xlsx (misal .xls atau .csv)
  }
  return greenRows;
}

export function createEmptyWorkbookState(fileName = 'TO_PRATUL_Pelanggan_AMR.xlsx') {
  return {
    fileName,
    sheetName: 'TO_PRATUL_AMR',
    preHeaderRows: [],
    headers: [...ALLOWED_HEADERS],
    idpelCol: 'Idpel',
    namaCol: 'Nama',
    alamatCol: 'Alamat',
    rows: [],
  };
}

export async function parseExcelBuffer(arrayBuffer, fileName) {
  const workbook = XLSX.read(arrayBuffer, { type: 'array', raw: false });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });

  if (!aoa.length) {
    return createEmptyWorkbookState(fileName);
  }

  const headerRowIndex = detectHeaderRowIndex(aoa);
  const preHeaderRows = aoa.slice(0, headerRowIndex);
  const rawHeaders = (aoa[headerRowIndex] || []).map((h) => String(h ?? '').trim());

  const greenRowSet = fileName?.toLowerCase().endsWith('.xlsx')
    ? await detectGreenRowsFromXlsx(arrayBuffer, headerRowIndex)
    : new Set();

  const colIndexMap = {};
  DIL_FIELDS.forEach((field) => {
    const matched = findMatchingHeader(rawHeaders, field.aliases);
    colIndexMap[field.label] = matched ? rawHeaders.indexOf(matched) : -1;
  });

  const dataRows = aoa.slice(headerRowIndex + 1);
  const rows = [];

  dataRows.forEach((rowArr, idx) => {
    const data = {};
    let hasValue = false;

    ALLOWED_HEADERS.forEach((label) => {
      const cIdx = colIndexMap[label];
      const val = cIdx >= 0 ? String(rowArr[cIdx] ?? '').trim() : '';
      data[label] = val;
      if (val) hasValue = true;
    });

    if (!hasValue) return;

    const isComplete = Boolean(data.Idpel && data.Trf && data.Daya && data.X && data.Y);
    const isLunas = greenRowSet.has(idx);

    rows.push({
      _id: crypto.randomUUID(),
      _rowNum: rows.length + 1,
      _status: isComplete || isLunas ? 'filled' : 'empty',
      _lunas: isLunas,
      _tglLunas: '',
      data,
    });
  });

  return {
    fileName,
    sheetName,
    preHeaderRows,
    headers: [...ALLOWED_HEADERS],
    idpelCol: 'Idpel',
    namaCol: 'Nama',
    alamatCol: 'Alamat',
    rows,
  };
}

export async function buildWorkbookBytes(sheetState) {
  const { preHeaderRows = [], rows = [], sheetName } = sheetState;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName || 'TO_PRATUL_AMR');

  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  // Baris sebelum header (jika ada judul laporan di Excel asli)
  preHeaderRows.forEach((preRow) => {
    ws.addRow(preRow);
  });

  // Baris Header (8 kolom wajib)
  const headerRow = ws.addRow([...ALLOWED_HEADERS]);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FF0F172A' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });

  const strictSet = new Set(DIL_FIELDS.filter((f) => f.textStrict).map((f) => f.label));

  // Baris Data
  rows.forEach((r) => {
    const values = ALLOWED_HEADERS.map((h) => String(r.data[h] ?? ''));
    const excelRow = ws.addRow(values);

    ALLOWED_HEADERS.forEach((h, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      if (strictSet.has(h)) {
        cell.numFmt = '@';
      }
      cell.border = thinBorder;
      cell.alignment = {
        vertical: 'middle',
        horizontal: h === 'Rupiah' ? 'right' : 'left',
      };

      // Jika LUNAS → beri warna HIJAU FULL pada seluruh baris IDPEL ini (kolom Idpel s/d Y)
      if (r._lunas) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF86EFAC' },
        };
        cell.font = {
          bold: h === 'Idpel' || h === 'Rupiah',
          color: { argb: 'FF064E3B' },
        };
      }
    });
  });

  ws.columns = [
    { width: 17 }, // Idpel
    { width: 9 },  // Trf
    { width: 12 }, // Daya
    { width: 30 }, // Nama
    { width: 40 }, // Alamat
    { width: 16 }, // Rupiah
    { width: 18 }, // X
    { width: 18 }, // Y
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export async function downloadExcelFile(sheetState) {
  const bytes = await buildWorkbookBytes(sheetState);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sheetState.fileName || 'TO_PRATUL_Pelanggan_AMR.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}

export async function openExcelWithAutoSave() {
  if (!window.showOpenFilePicker) {
    throw new Error('Browser ini tidak mendukung Auto-Save langsung. Gunakan Chrome/Edge atau klik "Buka Excel Biasa".');
  }
  const [fileHandle] = await window.showOpenFilePicker({
    types: [
      {
        description: 'Excel Spreadsheet',
        accept: {
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
          'application/vnd.ms-excel': ['.xls'],
        },
      },
    ],
    multiple: false,
  });
  const file = await fileHandle.getFile();
  const buffer = await file.arrayBuffer();
  const sheetState = await parseExcelBuffer(buffer, file.name);
  return { fileHandle, sheetState };
}

export async function writeExcelToFileHandle(fileHandle, sheetState) {
  if (!fileHandle) return;
  const bytes = await buildWorkbookBytes(sheetState);
  const writable = await fileHandle.createWritable();
  await writable.write(bytes);
  await writable.close();
}

export function autoFixSheetRows(sheetState) {
  const cleanedRows = sheetState.rows.map((r) => {
    const newData = {};
    ALLOWED_HEADERS.forEach((h) => {
      let val = String(r.data[h] ?? '')
        .replace(/^[:;.\-]+\s*/, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (h === 'Idpel' || h === 'Daya') {
        val = val.replace(/[^0-9]/g, '');
      }
      if (h === 'Rupiah' && !val) {
        val = '-';
      }
      newData[h] = val;
    });
    return { ...r, data: newData };
  });

  return { ...sheetState, headers: [...ALLOWED_HEADERS], rows: cleanedRows };
}
