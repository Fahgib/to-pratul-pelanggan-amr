import { useEffect, useState } from 'react';
import { Banknote, Upload, CheckCircle2 } from 'lucide-react';

export default function RupiahDropZone({
  loading,
  statusText,
  onProcessRupiahFiles,
  onProcessRupiahText,
}) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const handlePaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const items = e.clipboardData?.items;
      if (!items) return;

      const files = [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }

      if (files.length > 0) {
        e.preventDefault();
        onProcessRupiahFiles(files);
        return;
      }

      const text = e.clipboardData?.getData('text/plain');
      if (text && text.trim().length > 10) {
        e.preventDefault();
        onProcessRupiahText(text);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onProcessRupiahFiles, onProcessRupiahText]);

  const handleFileInput = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) onProcessRupiahFiles(files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    const files = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length > 0) onProcessRupiahFiles(files);
  };

  return (
    <section className="panel-card rupiah-primary-card">
      <div className="card-head">
        <span className="card-title">
          <Banknote size={15} className="title-ico-green" /> INPUT RUPIAH & CEK LUNAS
        </span>
        <span className="pill-green">Verifikasi Wajib</span>
      </div>

      <label
        className={`drop-area drop-area-green ${dragging ? 'is-dragging-green' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className="drop-circle green">
          <Upload size={22} />
        </div>
        <strong className="drop-heading">Upload SS Tabel Rupiah & Tgl Lunas</strong>
        <p className="drop-main">
          Pilih 1 atau banyak SS (JPG/PNG), tarik dari Finder, atau tekan <kbd>Cmd+V</kbd> / <kbd>Ctrl+V</kbd> (SS maupun copy teks tabel).
        </p>
        <span className="drop-cta green">Pilih Gambar SS Tagihan</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileInput}
          disabled={loading}
          hidden
        />
      </label>

      {loading && <div className="progress-pill green">{statusText || 'Membaca SS Rupiah...'}</div>}

      <div className="rupiah-note">
        <CheckCircle2 size={14} />
        <span>
          Otomatis mencocokkan <b>IDPEL</b> → mengisi kolom <b>Rupiah</b> saja → menandai <b>Hijau Full</b> jika <b>TGL LUNAS</b> terisi.
        </span>
      </div>
    </section>
  );
}
