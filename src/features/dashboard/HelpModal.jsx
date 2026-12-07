import { X, FileSpreadsheet, Upload, CheckCircle2, Download } from 'lucide-react';

export default function HelpModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box help-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3>Panduan Cepat Penggunaan (Karyawan)</h3>
            <p className="modal-sub">Alur kerja standar pengisian TO PRATUL Pelanggan AMR</p>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body help-body">
          <div className="help-step">
            <div className="help-badge blue"><FileSpreadsheet size={18} /></div>
            <div>
              <h4>1. Buka File Excel Dasar</h4>
              <p>
                Klik <b>Auto-Save Excel (.xlsx)</b> (Chrome/Edge) agar setiap hasil langsung tersimpan otomatis ke file asli, atau klik <b>Buka Excel Biasa</b>. Aplikasi otomatis merapikan file ke 8 kolom wajib: <i>Idpel, Trf, Daya, Nama, Alamat, Rupiah, X, Y</i>.
              </p>
            </div>
          </div>

          <div className="help-step">
            <div className="help-badge teal"><Upload size={18} /></div>
            <div>
              <h4>2. Upload Banyak PDF DIL Sekaligus atau Paste Foto</h4>
              <p>
                Klik kotak upload di kiri atas, blok banyak file PDF DIL sekaligus (<b>Ctrl+A / Cmd+A</b>) lalu buka—semua baris terisi otomatis berdasarkan IDPEL. Untuk input satu per satu, cukup tekan <b>Ctrl+V / Cmd+V</b> setelah screenshot atau copy teks web.
              </p>
            </div>
          </div>

          <div className="help-step">
            <div className="help-badge green"><CheckCircle2 size={18} /></div>
            <div>
              <h4>3. Verifikasi & Perbaiki Jika Ada yang Kosong</h4>
              <p>
                Jika muncul kotak kuning <b>Perlu Cek</b> setelah upload massal, klik tombol <b>Edit</b> pada baris tersebut untuk memastikan tidak ada angka yang terlewat. Kolom <b>Rupiah</b> otomatis diisi tanda <code>-</code> dan koordinat salah cetak otomatis dibenarkan.
              </p>
            </div>
          </div>

          <div className="help-step">
            <div className="help-badge dark"><Download size={18} /></div>
            <div>
              <h4>4. Unduh File Excel Selesai</h4>
              <p>
                Klik tombol hijau <b>Download (.xlsx)</b> di pojok kanan atas. Format angka IDPEL, Daya, X, dan Y sudah dikunci sebagai teks agar tidak rusak saat dibuka di Microsoft Excel.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-foot">
          <span className="foot-note">Shortcut cepat: tekan huruf [S] untuk melewati (Skip) IDPEL aktif.</span>
          <button className="btn-save" onClick={onClose}>Mengerti, Mulai Kerja</button>
        </div>
      </div>
    </div>
  );
}
