import { Upload, FileText, Image as ImageIcon } from 'lucide-react';

export default function FileUploader({ onFileSelect, loading, statusText }) {
  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
    e.target.value = '';
  };

  return (
    <div className="card upload-box">
      <label className="upload-label">
        <Upload size={28} />
        <div>
          <strong>Klik untuk Upload PDF DIL atau Screenshot (JPG/PNG)</strong>
          <p className="muted">
            Disarankan pakai file <b>PDF asli</b> agar pembacaan angka 100% akurat.
          </p>
        </div>
        <input
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp"
          onChange={handleChange}
          disabled={loading}
          hidden
        />
      </label>

      {loading && <div className="status-bar">{statusText || 'Memproses dokumen...'}</div>}

      <div className="badge-row">
        <span className="badge"><FileText size={14} /> PDF Native (Akurasi Tinggi)</span>
        <span className="badge"><ImageIcon size={14} /> Screenshot / Foto (Auto OCR)</span>
      </div>
    </div>
  );
}
