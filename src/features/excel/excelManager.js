import * as XLSX from 'xlsx';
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

export function parseExcelBuffer(arrayBuffer, fileName) {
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

  // Petakan HANYA 8 kolom yang diizinkan, buang semua kolom lain (NO. KONTRAK, NPWP, dll.)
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

    rows.push({
      _id: crypto.randomUUID(),
      _rowNum: idx + 1,
      _status: isComplete ? 'filled' : 'empty',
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

export function buildWorkbookBytes(sheetState) {
  const { preHeaderRows, rows, sheetName } = sheetState;
  const headers = [...ALLOWED_HEADERS];
  const body = rows.map((r) => headers.map((h) => r.data[h] ?? ''));
  const aoa = [...preHeaderRows, headers, ...body];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const startRow = preHeaderRows.length + 1;
  const range = XLSX.utils.decode_range(ws['!ref']);

  const strictSet = new Set(DIL_FIELDS.filter((f) => f.textStrict).map((f) => f.label));

  for (let R = startRow; R <= range.e.r; R++) {
    for (let C = 0; C < headers.length; C++) {
      const h = headers[C];
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[addr];
      if (!cell) continue;
      if (strictSet.has(h)) {
        cell.t = 's';
        cell.z = '@';
        cell.v = String(cell.v ?? '');
      }
    }
  }

  ws['!cols'] = [
    { wch: 16 }, // Idpel
    { wch: 10 }, // Trf
    { wch: 12 }, // Daya
    { wch: 28 }, // Nama
    { wch: 38 }, // Alamat
    { wch: 14 }, // Rupiah
    { wch: 18 }, // X
    { wch: 18 }, // Y
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName || 'TO_PRATUL_AMR');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

export function downloadExcelFile(sheetState) {
  const bytes = buildWorkbookBytes(sheetState);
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
  const sheetState = parseExcelBuffer(buffer, file.name);
  return { fileHandle, sheetState };
}

export async function writeExcelToFileHandle(fileHandle, sheetState) {
  if (!fileHandle) return;
  const bytes = buildWorkbookBytes(sheetState);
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
