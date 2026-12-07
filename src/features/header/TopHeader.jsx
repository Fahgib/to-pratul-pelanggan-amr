import { FileSpreadsheet, FolderOpen, Wand2, Download, ShieldCheck } from 'lucide-react';

export default function TopHeader({
  hasAutoSave,
  lastSavedAt,
  hasRows,
  onOpenAutoSave,
  onOpenRegularExcel,
  onAutoFix,
  onDownload,
}) {
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onOpenRegularExcel(file);
    e.target.value = '';
  };

  return (
    <header className="top-banner">
      <div className="brand-row">
        <div className="brand-icon">
          <FileSpreadsheet size={22} />
        </div>
        <div>
          <div className="brand-title-line">
            <h1>TO_PRATUL_Pelanggan_AMR</h1>
            <span className="unit-pill">UP3 JATINEGARA</span>
            {hasAutoSave && (
              <span className="sync-pill">
                <ShieldCheck size={13} /> Auto-Save Aktif {lastSavedAt ? `(${lastSavedAt})` : ''}
              </span>
            )}
          </div>
          <p className="brand-sub">
            Mendukung Auto-Save Excel (.xlsx), Paste Foto/Teks Web/PDF DIL, & Verifikasi Akurat
          </p>
        </div>
      </div>

      <div className="header-actions">
        <button className="hbtn hbtn-teal" onClick={onOpenAutoSave}>
          <FileSpreadsheet size={15} /> Auto-Save Excel (.xlsx)
        </button>

        <label className="hbtn hbtn-dark">
          <FolderOpen size={15} /> Buka Excel Biasa
          <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileChange} hidden />
        </label>

        <button className="hbtn hbtn-dark" onClick={onAutoFix} disabled={!hasRows}>
          <Wand2 size={15} /> Auto-Fix Format
        </button>

        <button className="hbtn hbtn-green" onClick={onDownload} disabled={!hasRows}>
          <Download size={15} /> Download (.xlsx)
        </button>
      </div>
    </header>
  );
}
