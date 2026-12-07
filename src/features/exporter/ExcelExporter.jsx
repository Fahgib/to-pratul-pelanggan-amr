import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { DIL_FIELDS } from '../../config/dilFields';

export default function ExcelExporter({ records }) {
  const handleExport = () => {
    if (!records.length) return;

    const headers = ['NO', ...DIL_FIELDS.map((f) => f.label)];
    const rows = records.map((rec, index) => [
      index + 1,
      ...DIL_FIELDS.map((f) => rec[f.key] || ''),
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);

    const range = XLSX.utils.decode_range(worksheet['!ref']);
    for (let R = 1; R <= range.e.r; ++R) {
      for (let C = 1; C <= range.e.c; ++C) {
        const field = DIL_FIELDS[C - 1];
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = worksheet[cellAddress];
        if (cell && field?.textStrict) {
          cell.t = 's';
          cell.z = '@';
          cell.v = String(cell.v ?? '');
        }
      }
    }

    worksheet['!cols'] = headers.map((h) => ({
      wch: Math.max(h.length + 4, 18),
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'TO_PRATUL_AMR');

    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `TO_PRATUL_Pelanggan_AMR_${dateStr}.xlsx`);
  };

  return (
    <button
      className="btn btn-success"
      onClick={handleExport}
      disabled={records.length === 0}
    >
      <Download size={16} /> Unduh Excel Selesai ({records.length})
    </button>
  );
}
