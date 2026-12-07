import { useEffect, useState } from 'react';
import { ClipboardPaste, Upload } from 'lucide-react';

export default function PasteDropZone({
  loading,
  statusText,
  targetLabel,
  onProcessFiles,
  onProcessRawText,
}) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const handlePaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const items = e.clipboardData?.items;
      if (!items) return;

      const pastedFiles = [];
      for (const item of items) {
        if (item.type.startsWith('image/') || item.type === 'application/pdf') {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }

      if (pastedFiles.length > 0) {
        e.preventDefault();
        onProcessFiles(pastedFiles);
        return;
      }

      const text = e.clipboardData?.getData('text/plain');
      if (text && text.trim().length > 10) {
        e.preventDefault();
        onProcessRawText(text);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onProcessFiles, onProcessRawText]);

  const handleFileInput = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) onProcessFiles(files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    const files = Array.from(e.dataTransfer.files || []).filter(
      (f) => f.type === 'application/pdf' || f.type.startsWith('image/') || f.name.toLowerCase().endsWith('.pdf')
    );
    if (files.length > 0) onProcessFiles(files);
  };

  return (
    <section className="panel-card">
      <div className="card-head">
        <span className="card-title">
          <ClipboardPaste size={15} /> Upload Banyak PDF / Foto / Paste Teks
        </span>
        <span className="pill-blue">Multi-Select & Drag</span>
      </div>

      <label
        className={`drop-area ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <Upload size={26} className="drop-icon" />
        <p className="drop-main">
          <b>Klik di sini untuk pilih banyak file PDF sekaligus</b> (pakai <kbd>Cmd+A</kbd> / <kbd>Shift+Klik</kbd>),
          tarik langsung dari Finder, atau tekan <kbd>Cmd+V</kbd>.
        </p>
        <p className="drop-sub">
          Upload 1 file → buka Verifikasi. Upload &gt;1 file → kerjakan semua otomatis berdasarkan IDPEL.
        </p>
        <input
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileInput}
          disabled={loading}
          hidden
        />
      </label>

      {loading && <div className="progress-pill">{statusText || 'Memproses data...'}</div>}

      <div className="target-bar">
        <span>Target 1 file:</span>
        <strong>{targetLabel}</strong>
      </div>
    </section>
  );
}
