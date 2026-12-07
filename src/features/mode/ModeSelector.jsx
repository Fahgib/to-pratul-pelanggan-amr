import { SlidersHorizontal, ChevronDown } from 'lucide-react';
import { DIL_FIELDS } from '../../config/dilFields';

export default function ModeSelector({
  selectedKeys,
  verifyBeforeApply,
  onToggleKey,
  onToggleVerify,
}) {
  return (
    <section className="panel-card compact-card">
      <div className="card-head">
        <span className="card-title">
          <SlidersHorizontal size={15} className="title-ico" /> PENGATURAN PENGISIAN
        </span>
        <span className="pill-blue">{selectedKeys.length}/{DIL_FIELDS.length} Kolom</span>
      </div>

      <label className="verify-toggle">
        <input
          type="checkbox"
          checked={verifyBeforeApply}
          onChange={(e) => onToggleVerify(e.target.checked)}
        />
        <span>
          <b>Verifikasi dulu saat input 1 file</b>
          <small>Tampilkan pratinjau dokumen & form edit sebelum masuk Excel</small>
        </span>
      </label>

      <details className="col-picker">
        <summary>
          <span>Atur Kolom Aktif (Default semua aktif)</span>
          <ChevronDown size={15} />
        </summary>
        <div className="col-list">
          {DIL_FIELDS.map((f) => {
            const checked = selectedKeys.includes(f.key);
            return (
              <label key={f.key} className={`col-check-row ${checked ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleKey(f.key)}
                />
                <span>
                  {f.label}
                  {f.key === 'rupiah' ? ' (otomatis "-")' : ''}
                </span>
              </label>
            );
          })}
        </div>
      </details>
    </section>
  );
}
