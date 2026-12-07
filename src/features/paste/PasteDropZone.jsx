import { useEffect, useState } from 'react';
import { FileUp, Upload } from 'lucide-react';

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
    <section className="panel-card upload-primary-card">
      <div className="card-head">
        <span className="card-title">
          <FileUp size={15} className="title-ico" /> INPUT DATA DIL (PDF / FOTO / TEKS)
        </span>
        <span className="pill-blue">Pilih Banyak File</span>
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
        <div className="drop-circle">
          <Upload size={22} />
        </div>
        <strong className="drop-heading">Klik untuk Pilih PDF DIL / Foto</strong>
        <p className="drop-main">
          Bisa pilih banyak file sekaligus (<kbd>Ctrl+A</kbd> / <kbd>Cmd+A</kbd>), tarik dari folder, atau tekan <kbd>Ctrl+V</kbd> / <kbd>Cmd+V</kbd>.
        </p>
        <span className="drop-cta">Pilih File dari Komputer</span>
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
        <span>Target input 1 file:</span>
        <strong>{targetLabel}</strong>
      </div>
    </section>
  );
}
