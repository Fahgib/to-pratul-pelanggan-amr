import { FileSpreadsheet, FolderOpen, Wand2, Download, ShieldCheck, HelpCircle } from 'lucide-react';

export default function TopHeader({
  hasAutoSave,
  lastSavedAt,
  hasRows,
  onOpenAutoSave,
  onOpenRegularExcel,
  onAutoFix,
  onDownload,
  onOpenHelp,
}) {
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onOpenRegularExcel(file);
    e.target.value = '';
  };

  return (
    <header className="top-banner">
      <div className="banner-inner">
        <div className="brand-row">
          <div className="brand-icon">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <div className="brand-title-line">
              <h1>TO PRATUL Pelanggan AMR</h1>
              <span className="unit-pill">UP3 JATINEGARA</span>
              {hasAutoSave && (
                <span className="sync-pill">
                  <ShieldCheck size={13} /> Auto-Save {lastSavedAt ? `• ${lastSavedAt}` : 'Aktif'}
                </span>
              )}
            </div>
            <p className="brand-sub">
              Sistem Pengisian Otomatis Data DIL PLN ke Excel 8 Kolom
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button className="hbtn hbtn-teal" onClick={onOpenAutoSave}>
            <FileSpreadsheet size={15} /> Auto-Save Excel (.xlsx)
          </button>

          <label className="hbtn hbtn-ghost">
            <FolderOpen size={15} /> Buka Excel Biasa
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileChange} hidden />
          </label>

          <button className="hbtn hbtn-ghost" onClick={onAutoFix} disabled={!hasRows} title="Rapikan spasi & format IDPEL">
            <Wand2 size={15} /> Rapikan
          </button>

          <button className="hbtn hbtn-green" onClick={onDownload} disabled={!hasRows}>
            <Download size={15} /> Download (.xlsx)
          </button>

          <button className="hbtn hbtn-help" onClick={onOpenHelp} title="Panduan Karyawan">
            <HelpCircle size={15} /> Panduan
          </button>
        </div>
      </div>
    </header>
  );
}
