import { useEffect } from 'react';
import { Copy, SkipForward, ChevronLeft, ChevronRight } from 'lucide-react';

export default function QueueNavigator({
  rows,
  activeRowIndex,
  idpelCol,
  namaCol,
  alamatCol,
  autoCopyNext,
  onToggleAutoCopy,
  onSelectIndex,
  onCopyIdpel,
  onSkipActive,
}) {
  const total = rows.length;
  const activeRow = rows[activeRowIndex] || null;
  const unfilledCount = rows.filter((r) => r._status === 'empty').length;

  useEffect(() => {
    const handleKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 's' && activeRow) {
        e.preventDefault();
        onSkipActive();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeRow, onSkipActive]);

  const idpelVal = activeRow?.data?.[idpelCol] || '-';
  const namaVal = activeRow?.data?.[namaCol] || 'Belum ada pelanggan';
  const alamatVal = activeRow?.data?.[alamatCol] || '';

  return (
    <section className="panel-card">
      <div className="card-head">
        <span className="card-title">ANTREAN IDPEL BELUM TERISI</span>
        <div className="head-pills">
          <span className="pill-gray">
            Urutan {total ? activeRowIndex + 1 : 0} / {total}
          </span>
          <span className="pill-amber">{unfilledCount} belum terisi</span>
        </div>
      </div>

      <div className="queue-box">
        <div className="queue-top">
          <div>
            <div className="queue-meta">
              {namaVal} {alamatVal ? `— ${alamatVal}` : ''}
            </div>
            <div className="queue-idpel-row">
              <span className="queue-idpel">{idpelVal}</span>
              {activeRow && <span className="row-tag">Baris #{activeRow._rowNum}</span>}
            </div>
          </div>

          <div className="nav-arrows">
            <button
              className="arrow-btn"
              disabled={!total || activeRowIndex <= 0}
              onClick={() => onSelectIndex(activeRowIndex - 1)}
              title="Sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="arrow-btn"
              disabled={!total || activeRowIndex >= total - 1}
              onClick={() => onSelectIndex(activeRowIndex + 1)}
              title="Berikutnya"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="queue-actions">
          <button
            className="qbtn qbtn-teal"
            disabled={!activeRow}
            onClick={() => onCopyIdpel(idpelVal)}
          >
            <Copy size={15} /> Salin IDPEL
          </button>
          <button
            className="qbtn qbtn-amber"
            disabled={!activeRow}
            onClick={onSkipActive}
          >
            <SkipForward size={15} /> Tidak Ada Data (Skip)
          </button>
        </div>

        <div className="queue-foot">
          <label className="small-check">
            <input
              type="checkbox"
              checked={autoCopyNext}
              onChange={(e) => onToggleAutoCopy(e.target.checked)}
            />
            <span>Auto-Copy IDPEL berikutnya otomatis</span>
          </label>
          <span className="shortcut-hint">Shortcut: [S] = Skip</span>
        </div>
      </div>

      <div className="legend-row">
        <span className="leg leg-green">Ada Data</span>
        <span className="leg leg-amber">Di-Skip</span>
        <span className="leg leg-gray">Belum Diisi</span>
      </div>
    </section>
  );
}
