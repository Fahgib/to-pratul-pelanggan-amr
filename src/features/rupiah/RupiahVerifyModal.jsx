import { useState, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  Save,
} from 'lucide-react';

export default function RupiahVerifyModal({ modalState, excelRows, onApply, onClose }) {
  const [items, setItems] = useState(() =>
    (modalState?.items || []).map((it) => {
      const matched = excelRows.find(
        (r) => String(r.data.Idpel || '').replace(/\D/g, '') === String(it.idpel || '').replace(/\D/g, '')
      );
      return {
        ...it,
        selected: Boolean(matched),
      };
    })
  );
  const [addUnmatched, setAddUnmatched] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  if (!modalState) return null;

  const previews = modalState.previews || [];

  const excelMap = useMemo(() => {
    const map = new Map();
    excelRows.forEach((r, idx) => {
      const cleanId = String(r.data.Idpel || '').replace(/\D/g, '');
      if (cleanId) map.set(cleanId, { row: r, index: idx });
    });
    return map;
  }, [excelRows]);

  const enrichedItems = items.map((it) => {
    const cleanId = String(it.idpel || '').replace(/\D/g, '');
    const match = excelMap.get(cleanId) || null;
    return { ...it, match };
  });

  const matchedCount = enrichedItems.filter((i) => i.selected && i.match).length;
  const newCount = addUnmatched
    ? enrichedItems.filter((i) => i.selected && !i.match && i.idpel.trim()).length
    : 0;
  const lunasCount = enrichedItems.filter(
    (i) => i.selected && i.lunas && (i.match || addUnmatched)
  ).length;
  const suspectCount = enrichedItems.filter((i) => i.selected && i.suspect).length;

  const updateItem = (id, patch) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it._id !== id) return it;
        const next = { ...it, ...patch };
        if (patch.rupiah !== undefined) {
          next.suspect = false;
          next.suspectReason = '';
        }
        if (patch.tglLunas !== undefined) {
          next.lunas = Boolean(String(patch.tglLunas).trim());
        }
        if (patch.idpel !== undefined) {
          const clean = String(patch.idpel).replace(/\D/g, '');
          if (excelMap.has(clean)) next.selected = true;
        }
        return next;
      })
    );
  };

  const handleAddManualItem = () => {
    setItems((prev) => [
      ...prev,
      {
        _id: crypto.randomUUID(),
        idpel: '',
        rupiah: '',
        tglLunas: '',
        lunas: false,
        suspect: false,
        suspectReason: '',
        selected: true,
      },
    ]);
  };

  const handleRemoveItem = (id) => {
    setItems((prev) => prev.filter((it) => it._id !== id));
  };

  const handleConfirm = () => {
    const toApply = enrichedItems.filter(
      (it) => it.selected && it.idpel.trim() && (it.match || addUnmatched)
    );
    if (toApply.length === 0) {
      alert('Belum ada baris IDPEL yang dipilih / cocok dengan Excel.');
      return;
    }
    onApply(toApply, addUnmatched);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box modal-xl">
        <div className="modal-head">
          <div>
            <h3>Verifikasi Nilai Rupiah & Status Lunas (Sebelum Masuk Excel)</h3>
            <p className="modal-sub">
              Cocokkan setiap angka <b>Rupiah</b> dan <b>Tgl Lunas</b> dengan gambar SS asli di atas. Baris <b>LUNAS</b> otomatis diwarnai hijau penuh di Excel.
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {suspectCount > 0 && (
          <div className="warn-banner">
            <AlertTriangle size={18} />
            <span>
              Ada <b>{suspectCount} baris</b> bertanda kuning yang perlu dicek ulang angkanya terhadap gambar SS asli!
            </span>
          </div>
        )}

        <div className="modal-body rupiah-modal-body">
          {previews.length > 0 && (
            <div className="ss-preview-section">
              <div className="ss-toolbar">
                <div className="ss-tabs">
                  {previews.map((p, idx) => (
                    <button
                      key={idx}
                      className={`ss-tab ${idx === activeImgIdx ? 'active' : ''}`}
                      onClick={() => setActiveImgIdx(idx)}
                    >
                      SS #{idx + 1}: {p.name}
                    </button>
                  ))}
                </div>
                <button className="act-btn" onClick={() => setZoomed((z) => !z)}>
                  {zoomed ? <ZoomOut size={13} /> : <ZoomIn size={13} />}
                  {zoomed ? 'Normal' : 'Perbesar SS'}
                </button>
              </div>

              <div className={`ss-scroll-box ${zoomed ? 'is-zoomed' : ''}`}>
                <img
                  src={previews[activeImgIdx]?.url}
                  alt="Screenshot Tagihan"
                  className="ss-image"
                />
              </div>
            </div>
          )}

          <div className="rupiah-verify-toolbar">
            <div className="rv-stats">
              <span>Terbaca: <b>{items.length}</b> baris</span>
              <span className="rv-pill green">Cocok di Excel: <b>{matchedCount}</b></span>
              <span className="rv-pill lunas">Tanda LUNAS (Hijau Full): <b>{lunasCount}</b></span>
            </div>

            <div className="rv-actions">
              <label className="small-check">
                <input
                  type="checkbox"
                  checked={addUnmatched}
                  onChange={(e) => setAddUnmatched(e.target.checked)}
                />
                <span>Tambahkan juga IDPEL yang belum ada di Excel</span>
              </label>
              <button className="act-btn act-edit" onClick={handleAddManualItem}>
                <Plus size={13} /> Tambah Baris Manual
              </button>
            </div>
          </div>

          <div className="table-wrap rupiah-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pilih</th>
                  <th>IDPEL (12 Digit)</th>
                  <th>Cocok di Excel</th>
                  <th>Nilai Rupiah (Edit Jika Beda)</th>
                  <th>Tgl Lunas</th>
                  <th>Hijau Full (Lunas)</th>
                  <th>Hapus</th>
                </tr>
              </thead>
              <tbody>
                {enrichedItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-cell">
                      Tidak ada baris IDPEL yang terbaca otomatis. Klik "+ Tambah Baris Manual" atau gunakan SS dengan resolusi lebih tajam.
                    </td>
                  </tr>
                ) : (
                  enrichedItems.map((it) => {
                    const rowCls = [
                      it.lunas ? 'rv-row-lunas' : '',
                      it.suspect ? 'rv-row-suspect' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <tr key={it._id} className={rowCls}>
                        <td>
                          <input
                            type="checkbox"
                            checked={it.selected}
                            onChange={(e) => updateItem(it._id, { selected: e.target.checked })}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="rv-input mono"
                            value={it.idpel}
                            onChange={(e) => updateItem(it._id, { idpel: e.target.value })}
                            placeholder="544100..."
                          />
                        </td>
                        <td>
                          {it.match ? (
                            <div className="match-ok">
                              <span className="match-row-tag">Baris #{it.match.row._rowNum}</span>
                              <span>{it.match.row.data.Nama || '(Tanpa Nama)'}</span>
                            </div>
                          ) : (
                            <span className="match-miss">Tidak ada di Excel</span>
                          )}
                        </td>
                        <td>
                          <input
                            type="text"
                            className={`rv-input mono rv-rupiah ${it.suspect ? 'rv-warn-input' : ''}`}
                            value={it.rupiah}
                            onChange={(e) => updateItem(it._id, { rupiah: e.target.value })}
                            placeholder="19,337,235"
                          />
                          {it.suspect && it.suspectReason && (
                            <div className="rv-hint-warn">{it.suspectReason}</div>
                          )}
                        </td>
                        <td>
                          <input
                            type="text"
                            className="rv-input mono rv-date"
                            value={it.tglLunas}
                            onChange={(e) => updateItem(it._id, { tglLunas: e.target.value })}
                            placeholder="-- (Belum)"
                          />
                        </td>
                        <td>
                          <label className={`lunas-toggle ${it.lunas ? 'is-lunas' : ''}`}>
                            <input
                              type="checkbox"
                              checked={it.lunas}
                              onChange={(e) => updateItem(it._id, { lunas: e.target.checked })}
                            />
                            <span>{it.lunas ? 'LUNAS' : 'Belum'}</span>
                          </label>
                        </td>
                        <td>
                          <button
                            className="act-btn act-del"
                            onClick={() => handleRemoveItem(it._id)}
                            title="Hapus baris ini"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="modal-foot">
          <span className="foot-note">
            <CheckCircle2 size={15} /> Update <b>{matchedCount}</b> baris Excel
            {newCount > 0 ? ` + ${newCount} baris baru` : ''} • <b>{lunasCount}</b> ditandai Hijau Full (LUNAS).
          </span>
          <div className="modal-btns">
            <button className="btn-cancel" onClick={onClose}>
              Batal
            </button>
            <button className="btn-save btn-save-green" onClick={handleConfirm}>
              <Save size={15} /> Terapkan Rupiah & Lunas ke Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
