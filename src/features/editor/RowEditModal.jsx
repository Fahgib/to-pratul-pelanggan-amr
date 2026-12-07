import { AlertTriangle, Save, X, CheckCircle2 } from 'lucide-react';

export default function RowEditModal({
  modalState,
  onChangeValue,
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
              Periksa setiap angka dan teks dengan teliti. Kolom berwarna biru adalah hasil ekstraksi baru.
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
          </div>
        </div>

        <div className="modal-foot">
          <span className="foot-note">
            <CheckCircle2 size={15} /> Pastikan IDPEL, NPWP, No APP, FM, & Koordinat sudah 100% sesuai.
          </span>
          <div className="modal-btns">
            <button className="btn-cancel" onClick={onClose}>
              Batal
            </button>
            <button className="btn-save" onClick={() => onSave(rowIndex, draftData)}>
              <Save size={15} /> Simpan ke Baris Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
