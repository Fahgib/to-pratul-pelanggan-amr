import { CheckCircle2, AlertTriangle, Save, X } from 'lucide-react';
import { DIL_FIELDS } from '../../config/dilFields';

export default function VerificationEditor({
  record,
  previewUrl,
  previewType,
  rawText,
  onChangeField,
  onSave,
  onCancel,
}) {
  if (!record) return null;

  const missingRequired = DIL_FIELDS.filter(
    (f) => f.required && !String(record[f.key] || '').trim()
  );

  return (
    <div className="card editor-wrapper">
      <div className="editor-header">
        <div>
          <h2>Verifikasi & Edit Data Pelanggan</h2>
          <p className="muted">
            File: <b>{record.fileName || 'Manual'}</b> — Cocokkan dokumen kiri dengan isian kanan sebelum simpan.
          </p>
        </div>
        <div className="btn-group">
          <button className="btn btn-secondary" onClick={onCancel}>
            <X size={16} /> Batal
          </button>
          <button className="btn btn-primary" onClick={onSave}>
            <Save size={16} /> Simpan & Tandai Terverifikasi
          </button>
        </div>
      </div>

      {missingRequired.length > 0 && (
        <div className="alert-warning">
          <AlertTriangle size={18} />
          <span>
            Perhatian! Kolom wajib belum terisi: <b>{missingRequired.map((f) => f.label).join(', ')}</b>
          </span>
        </div>
      )}

      <div className="split-view">
        <div className="preview-pane">
          <h3>Dokumen Asli</h3>
          {previewUrl ? (
            previewType === 'pdf' ? (
              <iframe src={previewUrl} title="PDF Preview" className="pdf-frame" />
            ) : (
              <img src={previewUrl} alt="Screenshot Preview" className="img-frame" />
            )
          ) : (
            <p className="muted">Tidak ada pratinjau file (mode edit dari tabel).</p>
          )}

          {rawText && (
            <details className="raw-box">
              <summary>Lihat Teks Mentah Hasil Ekstraksi</summary>
              <pre>{rawText}</pre>
            </details>
          )}
        </div>

        <div className="form-pane">
          <h3>Isian Data (Bisa Diperbaiki Langsung)</h3>
          <div className="form-grid">
            {DIL_FIELDS.map((field) => {
              const val = record[field.key] || '';
              const isEmptyRequired = field.required && !val.trim();

              return (
                <div key={field.key} className={`form-item ${isEmptyRequired ? 'needs-check' : ''}`}>
                  <label>
                    {field.label}
                    {field.required && <span className="req">*</span>}
                  </label>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => onChangeField(field.key, e.target.value)}
                    placeholder={`Masukkan ${field.label}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="verify-footer">
            <CheckCircle2 size={16} /> Pastikan ID Pelanggan, NPWP, Merk/No APP, FM, dan Koordinat sudah 100% sama.
          </div>
        </div>
      </div>
    </div>
  );
}
