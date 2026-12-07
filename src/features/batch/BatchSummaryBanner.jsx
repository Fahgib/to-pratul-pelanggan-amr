import { CheckCircle2, AlertTriangle, X, Pencil } from 'lucide-react';

export default function BatchSummaryBanner({ summary, onEditRow, onClose }) {
  if (!summary) return null;

  const hasIssues = summary.warnings.length > 0 || summary.failed.length > 0;

  return (
    <section className={`panel-card batch-banner ${hasIssues ? 'batch-warn' : 'batch-ok'}`}>
      <div className="batch-head">
        <div className="batch-title">
          {hasIssues ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <strong>Selesai Memproses {summary.total} File Sekaligus</strong>
          <span className="batch-stat">Diupdate: {summary.updated}</span>
          <span className="batch-stat">Baris Baru: {summary.added}</span>
          {summary.warnings.length > 0 && (
            <span className="batch-stat warn">Perlu Cek: {summary.warnings.length}</span>
          )}
          {summary.failed.length > 0 && (
            <span className="batch-stat err">Gagal: {summary.failed.length}</span>
          )}
        </div>
        <button className="close-btn" onClick={onClose} title="Tutup Ringkasan">
          <X size={15} />
        </button>
      </div>

      {summary.warnings.length > 0 && (
        <div className="batch-list">
          <p className="batch-sub">Baris dengan kolom belum lengkap (klik Edit untuk perbaiki):</p>
          {summary.warnings.map((w, idx) => (
            <div key={idx} className="batch-item">
              <span>
                <b>Baris #{w.rowNum}</b> ({w.idpel}) — <i>{w.fileName}</i> | Kosong:{' '}
                <b>{w.missing.join(', ')}</b>
              </span>
              <button className="act-btn act-edit" onClick={() => onEditRow(w.rowIndex)}>
                <Pencil size={12} /> Edit
              </button>
            </div>
          ))}
        </div>
      )}

      {summary.failed.length > 0 && (
        <div className="batch-list">
          <p className="batch-sub">File gagal diproses:</p>
          {summary.failed.map((f, idx) => (
            <div key={idx} className="batch-item err-item">
              <span>
                <b>{f.fileName}</b> — {f.reason}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
