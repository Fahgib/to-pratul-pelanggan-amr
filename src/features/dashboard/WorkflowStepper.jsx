import { CheckCircle2, Users, Clock, BadgeCheck, FileSpreadsheet, Upload, Download } from 'lucide-react';

export default function WorkflowStepper({ rows }) {
  const total = rows.length;
  const filled = rows.filter((r) => r._status === 'filled').length;
  const lunas = rows.filter((r) => r._lunas).length;
  const empty = rows.filter((r) => r._status === 'empty').length;
  const pct = total > 0 ? Math.round(((total - empty) / total) * 100) : 0;

  const step1Done = total > 0;
  const step2Done = filled > 0;

  return (
    <section className="overview-strip">
      <div className="stepper-card">
        <div className={`step-item ${step1Done ? 'done' : 'active'}`}>
          <div className="step-num">{step1Done ? <CheckCircle2 size={15} /> : '1'}</div>
          <div>
            <strong>Buka Excel Dasar</strong>
            <span>Pilih file .xlsx dari komputer</span>
          </div>
          <FileSpreadsheet size={16} className="step-ico" />
        </div>

        <div className="step-line" />

        <div className={`step-item ${step2Done ? 'done' : step1Done ? 'active' : ''}`}>
          <div className="step-num">{step2Done ? <CheckCircle2 size={15} /> : '2'}</div>
          <div>
            <strong>Input DIL / SS Rupiah</strong>
            <span>Isi data & cek tanda Lunas</span>
          </div>
          <Upload size={16} className="step-ico" />
        </div>

        <div className="step-line" />

        <div className={`step-item ${step2Done ? 'active' : ''}`}>
          <div className="step-num">3</div>
          <div>
            <strong>Cek & Unduh Hasil</strong>
            <span>Baris Lunas otomatis Hijau Full</span>
          </div>
          <Download size={16} className="step-ico" />
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Baris</span>
            <Users size={15} className="kpi-ico blue" />
          </div>
          <strong>{total}</strong>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Sudah Terisi</span>
            <CheckCircle2 size={15} className="kpi-ico green" />
          </div>
          <div className="kpi-val-row">
            <strong>{filled}</strong>
            <span className="kpi-pct">{pct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="kpi-card kpi-lunas-card">
          <div className="kpi-top">
            <span>Lunas (Hijau)</span>
            <BadgeCheck size={15} className="kpi-ico emerald" />
          </div>
          <strong>{lunas}</strong>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Belum Diisi</span>
            <Clock size={15} className="kpi-ico slate" />
          </div>
          <strong>{empty}</strong>
        </div>
      </div>
    </section>
  );
}
