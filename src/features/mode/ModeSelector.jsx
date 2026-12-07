import { Sliders } from 'lucide-react';
import { DIL_FIELDS } from '../../config/dilFields';

export default function ModeSelector({
  selectedKeys,
  verifyBeforeApply,
  onToggleKey,
  onToggleVerify,
}) {
  return (
    <section className="panel-card">
      <div className="card-head">
        <span className="card-title">
          <Sliders size={15} /> KOLOM PENGISIAN (8 KOLOM)
        </span>
        <span className="pill-blue">{selectedKeys.length} / {DIL_FIELDS.length} Aktif</span>
      </div>

      <label className="verify-toggle">
        <input
          type="checkbox"
          checked={verifyBeforeApply}
          onChange={(e) => onToggleVerify(e.target.checked)}
        />
        <span>
          <b>Verifikasi dulu sebelum masuk Excel</b> (Cek ulang angka & teks sebelum simpan)
        </span>
      </label>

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
                {f.key === 'rupiah' ? ' (otomatis isi "-")' : ''}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
