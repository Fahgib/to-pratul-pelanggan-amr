import { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Copy,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FolderOpen,
  CheckCircle2,
  Clock,
  SkipForward,
  BadgeCheck,
} from 'lucide-react';
import { ALLOWED_HEADERS } from '../../config/dilFields';

const PAGE_SIZE = 20;

export default function ExcelDataTable({
  sheetState,
  activeRowIndex,
  hasAutoSave,
  onSelectTarget,
  onEditRow,
  onSkipRow,
  onDeleteRow,
  onCopyIdpel,
  onAddManualRow,
  onOpenAutoSave,
  onOpenRegularExcel,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { fileName, rows } = sheetState;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .map((r, originalIdx) => ({ row: r, originalIdx }))
      .filter(({ row }) => {
        if (statusFilter === 'lunas' && !row._lunas) return false;
        if (statusFilter !== 'all' && statusFilter !== 'lunas' && row._status !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return Object.values(row.data).some((v) => String(v).toLowerCase().includes(q));
      });
  }, [rows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleSlice = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleEmptyExcelInput = (e) => {
    const file = e.target.files?.[0];
    if (file) onOpenRegularExcel(file);
    e.target.value = '';
  };

  return (
    <section className="panel-card table-panel">
      <div className="table-top-bar">
        <div>
          <div className="file-title-row">
            <h2>{fileName}</h2>
            <span className={`badge-save ${hasAutoSave ? 'live' : ''}`}>
              {hasAutoSave ? 'Tersimpan Otomatis' : 'Mode Browser'}
            </span>
          </div>
          <p className="stats-line">
            Baris berwarna <b>hijau penuh</b> menandakan <b>LUNAS</b> dan ikut terwarnai hijau di file Excel.
          </p>
        </div>

        <div className="table-controls">
          <div className="search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Cari Idpel / Nama / Alamat..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Semua Status</option>
            <option value="lunas">Sudah Lunas (Hijau)</option>
            <option value="empty">Belum Terisi</option>
            <option value="filled">Sudah Terisi</option>
            <option value="skipped">Di-Skip</option>
          </select>

          <button className="btn-dark-sm" onClick={onAddManualRow}>
            <Plus size={14} /> Tambah IDPEL
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="onboarding-empty">
          <div className="empty-icon-wrap">
            <FileSpreadsheet size={34} />
          </div>
          <h3>Mulai dengan Membuka File Excel TO PRATUL</h3>
          <p>
            Pilih file Excel dasar Anda untuk mengisi baris pelanggan yang sudah ada, lalu upload PDF DIL atau SS Rupiah di panel kiri.
          </p>
          <div className="empty-actions">
            <button className="btn-cta-teal" onClick={onOpenAutoSave}>
              <FileSpreadsheet size={16} /> Buka dengan Auto-Save (.xlsx)
            </button>
            <label className="btn-cta-outline">
              <FolderOpen size={16} /> Buka Excel Biasa
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleEmptyExcelInput} hidden />
            </label>
          </div>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Status</th>
                  {ALLOWED_HEADERS.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                  <th className="sticky-col-head">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleSlice.length === 0 ? (
                  <tr>
                    <td colSpan={ALLOWED_HEADERS.length + 3} className="empty-cell">
                      Tidak ada data yang cocok dengan pencarian atau filter.
                    </td>
                  </tr>
                ) : (
                  visibleSlice.map(({ row, originalIdx }) => {
                    const isActive = originalIdx === activeRowIndex;
                    const rowClass = [
                      row._lunas ? 'row-lunas' : '',
                      !row._lunas && row._status === 'filled' ? 'row-filled' : '',
                      !row._lunas && row._status === 'skipped' ? 'row-skipped' : '',
                      isActive ? 'row-active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    const idpelVal = row.data.Idpel || '';

                    return (
                      <tr key={row._id} className={rowClass}>
                        <td className="num-cell">{row._rowNum}</td>
                        <td>
                          {row._lunas ? (
                            <span
                              className="st-pill st-lunas"
                              title={row._tglLunas ? `Lunas: ${row._tglLunas}` : 'Lunas'}
                            >
                              <BadgeCheck size={12} /> LUNAS
                            </span>
                          ) : row._status === 'filled' ? (
                            <span className="st-pill st-done"><CheckCircle2 size={12} /> Selesai</span>
                          ) : row._status === 'skipped' ? (
                            <span className="st-pill st-skip"><SkipForward size={12} /> Skip</span>
                          ) : (
                            <span className="st-pill st-wait"><Clock size={12} /> Belum</span>
                          )}
                        </td>
                        <td className="mono idpel-cell">
                          <span>{idpelVal || '-'}</span>
                          {idpelVal && (
                            <button
                              className="mini-copy"
                              title="Salin IDPEL"
                              onClick={() => onCopyIdpel(idpelVal)}
                            >
                              <Copy size={12} />
                            </button>
                          )}
                        </td>
                        <td><span className="trf-chip">{row.data.Trf || '-'}</span></td>
                        <td className="mono">{row.data.Daya || '-'}</td>
                        <td className="bold-cell">{row.data.Nama || '-'}</td>
                        <td className="val-cell" title={row.data.Alamat || ''}>{row.data.Alamat || '-'}</td>
                        <td className="mono rupiah-cell">{row.data.Rupiah || '-'}</td>
                        <td className="mono">{row.data.X || '-'}</td>
                        <td className="mono">{row.data.Y || '-'}</td>
                        <td className="sticky-col">
                          <div className="row-actions">
                            <button
                              className={`act-btn ${isActive ? 'act-current' : ''}`}
                              onClick={() => onSelectTarget(originalIdx)}
                              title="Jadikan baris target"
                            >
                              Target
                            </button>
                            <button
                              className="act-btn act-edit"
                              onClick={() => onEditRow(originalIdx)}
                              title="Edit baris ini"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              className="act-btn act-skip"
                              onClick={() => onSkipRow(originalIdx)}
                              title="Tandai Skip / Batal Skip"
                            >
                              Skip
                            </button>
                            <button
                              className="act-btn act-del"
                              onClick={() => onDeleteRow(originalIdx)}
                              title="Hapus baris"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            <span>
              Menampilkan {filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredRows.length)} dari {filteredRows.length} baris
            </span>
            <div className="pager">
              <button disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
                Sebelumnya
              </button>
              <span>
                Hal {safePage} / {totalPages}
              </span>
              <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
                Berikutnya
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
