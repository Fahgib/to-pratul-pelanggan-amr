import { useState, useMemo } from 'react';
import { Search, Plus, Copy, Pencil, CheckCircle2 } from 'lucide-react';
import { ALLOWED_HEADERS } from '../../config/dilFields';

const PAGE_SIZE = 20;

export default function ExcelDataTable({
  sheetState,
  activeRowIndex,
  hasAutoSave,
  onSelectTarget,
  onEditRow,
  onSkipRow,
  onCopyIdpel,
  onAddManualRow,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { fileName, rows } = sheetState;

  const stats = useMemo(() => {
    const filled = rows.filter((r) => r._status === 'filled').length;
    const skipped = rows.filter((r) => r._status === 'skipped').length;
    const empty = rows.length - filled - skipped;
    return { total: rows.length, filled, skipped, empty };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .map((r, originalIdx) => ({ row: r, originalIdx }))
      .filter(({ row }) => {
        if (statusFilter !== 'all' && row._status !== statusFilter) return false;
        if (!q) return true;
        return Object.values(row.data).some((v) => String(v).toLowerCase().includes(q));
      });
  }, [rows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleSlice = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="panel-card table-panel">
      <div className="table-top-bar">
        <div>
          <div className="file-title-row">
            <h2>{fileName}</h2>
            <span className={`badge-save ${hasAutoSave ? 'live' : ''}`}>
              {hasAutoSave ? 'Tersimpan Otomatis' : 'Mode Browser (Klik Download)'}
            </span>
          </div>
          <p className="stats-line">
            Total: <b>{stats.total}</b> baris | Ada Data: <b>{stats.filled}</b> | Di-Skip (Kuning):{' '}
            <b>{stats.skipped}</b> | Belum Terisi: <b>{stats.empty}</b>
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
            <option value="all">Semua Baris</option>
            <option value="empty">Belum Terisi</option>
            <option value="filled">Sudah Terisi</option>
            <option value="skipped">Di-Skip</option>
          </select>

          <button className="btn-dark-sm" onClick={onAddManualRow}>
            <Plus size={14} /> Tambah IDPEL
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              {ALLOWED_HEADERS.map((col) => (
                <th key={col}>{col}</th>
              ))}
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {visibleSlice.length === 0 ? (
              <tr>
                <td colSpan={ALLOWED_HEADERS.length + 2} className="empty-cell">
                  {rows.length === 0
                    ? 'Belum ada file Excel dibuka. Klik "Auto-Save Excel (.xlsx)" atau "Buka Excel Biasa" di atas.'
                    : 'Tidak ada baris yang cocok dengan pencarian/filter.'}
                </td>
              </tr>
            ) : (
              visibleSlice.map(({ row, originalIdx }) => {
                const isActive = originalIdx === activeRowIndex;
                const rowClass = [
                  row._status === 'filled' ? 'row-filled' : '',
                  row._status === 'skipped' ? 'row-skipped' : '',
                  isActive ? 'row-active' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                const idpelVal = row.data.Idpel || '';

                return (
                  <tr key={row._id} className={rowClass}>
                    <td>
                      {row._rowNum}
                      {row._status === 'filled' && <CheckCircle2 size={13} className="ok-ico" />}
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
                    <td>{row.data.Trf || '-'}</td>
                    <td className="mono">{row.data.Daya || '-'}</td>
                    <td className="bold-cell">{row.data.Nama || '-'}</td>
                    <td className="val-cell">{row.data.Alamat || '-'}</td>
                    <td className="mono">{row.data.Rupiah || '-'}</td>
                    <td className="mono">{row.data.X || '-'}</td>
                    <td className="mono">{row.data.Y || '-'}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className={`act-btn ${isActive ? 'act-current' : ''}`}
                          onClick={() => onSelectTarget(originalIdx)}
                        >
                          Target
                        </button>
                        <button className="act-btn act-edit" onClick={() => onEditRow(originalIdx)}>
                          <Pencil size={12} /> Edit
                        </button>
                        <button className="act-btn act-skip" onClick={() => onSkipRow(originalIdx)}>
                          Skip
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
            Hal {safePage}/{totalPages}
          </span>
          <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  );
}
