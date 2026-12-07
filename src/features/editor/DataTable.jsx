import { Pencil, Trash2, CheckCircle, AlertCircle } from 'lucide-react';

export default function DataTable({ records, onEdit, onDelete }) {
  if (records.length === 0) {
    return (
      <div className="card empty-state">
        Belum ada data pelanggan. Upload file PDF DIL atau Screenshot di atas untuk mulai mengisi tabel.
      </div>
    );
  }

  return (
    <div className="card">
      <h3>Daftar Pelanggan Siap Unduh ({records.length} data)</h3>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Status</th>
              <th>ID Pelanggan</th>
              <th>Nama</th>
              <th>Tarif / Daya</th>
              <th>Merk / Type / No APP</th>
              <th>FM KWH</th>
              <th>Koordinat X / Y</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec, idx) => (
              <tr key={rec.id}>
                <td>{idx + 1}</td>
                <td>
                  {rec.verified ? (
                    <span className="status-ok"><CheckCircle size={14} /> Valid</span>
                  ) : (
                    <span className="status-warn"><AlertCircle size={14} /> Cek</span>
                  )}
                </td>
                <td className="mono">{rec.id_pelanggan}</td>
                <td>{rec.nama}</td>
                <td>{rec.tarif_daya}</td>
                <td className="mono">{rec.merk_type_no_app}</td>
                <td>{rec.fm_kwh}</td>
                <td className="mono">{rec.koordinat_x}, {rec.koordinat_y}</td>
                <td>
                  <div className="btn-group">
                    <button className="btn-icon" title="Edit" onClick={() => onEdit(rec)}>
                      <Pencil size={15} />
                    </button>
                    <button className="btn-icon danger" title="Hapus" onClick={() => onDelete(rec.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
