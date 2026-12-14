import { AlertTriangle, Save, X, CheckCircle2, BadgeCheck } from 'lucide-react';

export default function RowEditModal({
  modalState,
  onChangeValue,
  onChangeMeta,
  onSave,
  onClose,
}) {
  if (!modalState) return null;

  const {
    title,
    rowIndex,
    rowNum,
    headers,
    draftData,
    lunas = false,
    tglLunas = '',
    changedCols,
    previewUrl,
    previewType,
    rawText,
    idpelMismatchWarning,
  } = modalState;

  const hasPreview = Boolean(previewUrl || rawText);

  return (
    <div className="modal-backdrop">
      <div className={`modal-box ${hasPreview ? 'modal-wide' : ''}`}>
        <div className="modal-head">
          <div>
            <h3>
              {title} — Baris #{rowNum}
            </h3>
            <p className="modal-sub">
              Periksa setiap angka dan teks dengan teliti. Kolom biru adalah hasil ekstraksi baru.
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {idpelMismatchWarning && (
          <div className="warn-banner">
            <AlertTriangle size={18} />
            <span>{idpelMismatchWarning}</span>
          </div>
        )}

        <div className={`modal-body ${hasPreview ? 'split-modal' : ''}`}>
          {hasPreview && (
            <div className="modal-preview">
              <h4>Sumber Dokumen / Teks Asli</h4>
              {previewUrl && previewType === 'pdf' && (
                <iframe src={previewUrl} title="PDF Preview" className="preview-pdf" />
              )}
              {previewUrl && previewType === 'image' && (
                <img src={previewUrl} alt="Screenshot" className="preview-img" />
              )}
              {rawText && (
                <details open={!previewUrl} className="raw-preview">
                  <summary>Teks Mentah Hasil Pembacaan</summary>
                  <pre>{rawText}</pre>
                </details>
              )}
            </div>
          )}

          <div className="modal-form">
            <h4>Semua Kolom Baris #{rowNum} (Bisa Diperbaiki Langsung)</h4>
            <div className="edit-grid">
              {headers.map((col) => {
                const isUpdated = changedCols?.includes(col);
                return (
                  <div key={col} className={`edit-field ${isUpdated ? 'is-updated' : ''}`}>
                    <label>
                      {col}
                      {isUpdated && <span className="tag-new">Baru</span>}
                    </label>
                    <input
                      type="text"
                      value={draftData[col] ?? ''}
                      onChange={(e) => onChangeValue(col, e.target.value)}
                    />
                  </div>
                );
              })}
            </div>

            <div className={`lunas-edit-box ${lunas ? 'active' : ''}`}>
              <label className="lunas-edit-check">
                <input
                  type="checkbox"
                  checked={lunas}
                  onChange={(e) => onChangeMeta({ lunas: e.target.checked })}
                />
                <BadgeCheck size={16} />
                <span>
                  <b>Tandai LUNAS (Warna Hijau Full di Excel)</b>
                </span>
              </label>

              <input
                type="text"
                className="lunas-date-input mono"
                value={tglLunas}
                onChange={(e) =>
                  onChangeMeta({
                    tglLunas: e.target.value,
                    lunas: Boolean(e.target.value.trim()) ? true : lunas,
                  })
                }
                placeholder="Tgl Lunas (opsional, mis. 11-12-2026)"
              />
            </div>
          </div>
        </div>

        <div className="modal-foot">
          <span className="foot-note">
            <CheckCircle2 size={15} /> Pastikan IDPEL, Rupiah, Daya, X, dan Y sudah 100% sesuai.
          </span>
          <div className="modal-btns">
            <button className="btn-cancel" onClick={onClose}>
              Batal
            </button>
            <button
              className="btn-save"
              onClick={() => onSave(rowIndex, draftData, { lunas, tglLunas })}
            >
              <Save size={15} /> Simpan ke Baris Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
