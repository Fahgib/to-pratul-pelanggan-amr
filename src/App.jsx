import { useState, useCallback } from 'react';
import { DIL_FIELDS, ALLOWED_HEADERS } from './config/dilFields';
import {
  createEmptyWorkbookState,
  parseExcelBuffer,
  downloadExcelFile,
  openExcelWithAutoSave,
  writeExcelToFileHandle,
  autoFixSheetRows,
} from './features/excel/excelManager';
import { extractTextFromPDF } from './features/extractor/pdfExtractor';
import { extractTextFromImage } from './features/extractor/ocrExtractor';
import { parseDilText } from './features/extractor/dilParser';
import { processBatchFiles } from './features/batch/batchProcessor';
import BatchSummaryBanner from './features/batch/BatchSummaryBanner';
import TopHeader from './features/header/TopHeader';
import WorkflowStepper from './features/dashboard/WorkflowStepper';
import HelpModal from './features/dashboard/HelpModal';
import ModeSelector from './features/mode/ModeSelector';
import QueueNavigator from './features/queue/QueueNavigator';
import PasteDropZone from './features/paste/PasteDropZone';
import ExcelDataTable from './features/table/ExcelDataTable';
import RowEditModal from './features/editor/RowEditModal';

export default function App() {
  const [sheetState, setSheetState] = useState(() => createEmptyWorkbookState());
  const [fileHandle, setFileHandle] = useState(null);
  const [lastSavedAt, setLastSavedAt] = useState('');

  const [selectedKeys, setSelectedKeys] = useState(() => DIL_FIELDS.map((f) => f.key));
  const [verifyBeforeApply, setVerifyBeforeApply] = useState(true);

  const [activeRowIndex, setActiveRowIndex] = useState(0);
  const [autoCopyNext, setAutoCopyNext] = useState(true);

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [toast, setToast] = useState('');
  const [modalState, setModalState] = useState(null);
  const [batchSummary, setBatchSummary] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const persistIfAutoSave = useCallback(
    async (nextState, handleOverride) => {
      const handle = handleOverride !== undefined ? handleOverride : fileHandle;
      if (!handle) return;
      try {
        await writeExcelToFileHandle(handle, nextState);
        setLastSavedAt(new Date().toLocaleTimeString('id-ID', { hour12: false }));
      } catch (err) {
        showToast(`Gagal Auto-Save: ${err.message}`);
      }
    },
    [fileHandle]
  );

  const copyToClipboard = useCallback((text) => {
    if (!text || text === '-') return;
    navigator.clipboard?.writeText(String(text));
    showToast(`IDPEL ${text} disalin ke clipboard`);
  }, []);

  const moveToNextEmpty = useCallback(
    (rows, fromIndex) => {
      let nextIdx = rows.findIndex((r, idx) => idx > fromIndex && r._status === 'empty');
      if (nextIdx === -1) {
        nextIdx = rows.findIndex((r) => r._status === 'empty');
      }
      if (nextIdx !== -1) {
        setActiveRowIndex(nextIdx);
        if (autoCopyNext) {
          const nextIdpel = rows[nextIdx]?.data?.Idpel;
          if (nextIdpel) navigator.clipboard?.writeText(String(nextIdpel));
        }
      }
    },
    [autoCopyNext]
  );

  const handleOpenAutoSave = async () => {
    try {
      const { fileHandle: handle, sheetState: parsed } = await openExcelWithAutoSave();
      setFileHandle(handle);
      setSheetState(parsed);
      setBatchSummary(null);
      const firstEmpty = parsed.rows.findIndex((r) => r._status === 'empty');
      setActiveRowIndex(firstEmpty !== -1 ? firstEmpty : 0);
      await persistIfAutoSave(parsed, handle);
      showToast(`Excel "${parsed.fileName}" terhubung dengan Auto-Save.`);
    } catch (err) {
      if (err.name !== 'AbortError') alert(err.message);
    }
  };

  const handleOpenRegularExcel = async (file) => {
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseExcelBuffer(buffer, file.name);
      setFileHandle(null);
      setLastSavedAt('');
      setSheetState(parsed);
      setBatchSummary(null);
      const firstEmpty = parsed.rows.findIndex((r) => r._status === 'empty');
      setActiveRowIndex(firstEmpty !== -1 ? firstEmpty : 0);
      showToast(`Excel "${parsed.fileName}" dimuat (${parsed.rows.length} baris).`);
    } catch (err) {
      alert(`Gagal membuka Excel: ${err.message}`);
    }
  };

  const handleAutoFix = async () => {
    const fixed = autoFixSheetRows(sheetState);
    setSheetState(fixed);
    await persistIfAutoSave(fixed);
    showToast('Seluruh baris berhasil dirapikan & Rupiah kosong diisi "-".');
  };

  const handleToggleKey = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddManualRow = async () => {
    const idpel = prompt('Masukkan IDPEL (12 digit):');
    if (idpel === null) return;
    const nama = prompt('Masukkan Nama pelanggan (opsional):') || '';

    const data = {
      Idpel: idpel.trim(),
      Trf: '',
      Daya: '',
      Nama: nama.trim(),
      Alamat: '',
      Rupiah: '-',
      X: '',
      Y: '',
    };

    const newRow = {
      _id: crypto.randomUUID(),
      _rowNum: sheetState.rows.length + 1,
      _status: 'empty',
      data,
    };

    const nextState = { ...sheetState, rows: [...sheetState.rows, newRow] };
    setSheetState(nextState);
    setActiveRowIndex(nextState.rows.length - 1);
    await persistIfAutoSave(nextState);
    showToast('Baris IDPEL baru ditambahkan.');
  };

  const handleSkipRow = useCallback(
    async (index) => {
      const idx = index !== undefined ? index : activeRowIndex;
      if (!sheetState.rows[idx]) return;
      const nextRows = sheetState.rows.map((r, i) =>
        i === idx ? { ...r, _status: r._status === 'skipped' ? 'empty' : 'skipped' } : r
      );
      const nextState = { ...sheetState, rows: nextRows };
      setSheetState(nextState);
      await persistIfAutoSave(nextState);
      if (idx === activeRowIndex) moveToNextEmpty(nextRows, idx);
    },
    [activeRowIndex, sheetState, persistIfAutoSave, moveToNextEmpty]
  );

  const handleDeleteRow = async (index) => {
    const target = sheetState.rows[index];
    if (!target) return;
    const label = target.data.Idpel || `Baris #${target._rowNum}`;
    if (!confirm(`Hapus data pelanggan ${label} dari tabel?`)) return;

    const nextRows = sheetState.rows
      .filter((_, i) => i !== index)
      .map((r, idx) => ({ ...r, _rowNum: idx + 1 }));

    const nextState = { ...sheetState, rows: nextRows };
    setSheetState(nextState);
    setActiveRowIndex((prev) => Math.max(0, Math.min(prev, nextRows.length - 1)));
    await persistIfAutoSave(nextState);
    showToast(`Data ${label} dihapus.`);
  };

  const applyExtractedData = async (rawText, previewUrl = '', previewType = '', fileName = '') => {
    const parsed = parseDilText(rawText);
    if (!parsed.idpel && fileName) {
      const fnMatch = fileName.match(/\b\d{12}\b/);
      if (fnMatch) parsed.idpel = fnMatch[0];
    }

    const detectedIdpel = parsed.idpel || '';
    let targetIdx = activeRowIndex;
    let idpelMismatchWarning = '';

    if (detectedIdpel && sheetState.rows.length > 0) {
      const matchIdx = sheetState.rows.findIndex(
        (r) => String(r.data.Idpel || '').replace(/\D/g, '') === detectedIdpel
      );
      if (matchIdx !== -1) {
        targetIdx = matchIdx;
      } else {
        const activeIdpel = sheetState.rows[activeRowIndex]?.data?.Idpel || '';
        if (activeIdpel && activeIdpel !== detectedIdpel) {
          idpelMismatchWarning = `Perhatian! IDPEL di dokumen (${detectedIdpel}) berbeda dengan baris antrean aktif (${activeIdpel}). Cek kembali sebelum simpan!`;
        }
      }
    }

    let workingState = sheetState;
    if (workingState.rows.length === 0) {
      const emptyData = {};
      ALLOWED_HEADERS.forEach((h) => (emptyData[h] = h === 'Rupiah' ? '-' : ''));
      workingState = {
        ...workingState,
        rows: [{ _id: crypto.randomUUID(), _rowNum: 1, _status: 'empty', data: emptyData }],
      };
      targetIdx = 0;
    }

    const targetRow = workingState.rows[targetIdx];
    const draftData = { ...targetRow.data };
    const changedCols = [];

    for (const field of DIL_FIELDS) {
      if (!selectedKeys.includes(field.key)) continue;
      if (field.key === 'rupiah') {
        draftData.Rupiah = '-';
        changedCols.push('Rupiah');
        continue;
      }
      const val = parsed[field.key];
      if (!val) continue;
      draftData[field.label] = val;
      changedCols.push(field.label);
    }

    if (verifyBeforeApply) {
      if (workingState !== sheetState) setSheetState(workingState);
      setActiveRowIndex(targetIdx);
      setModalState({
        title: 'Verifikasi Data Sebelum Masuk Excel',
        rowIndex: targetIdx,
        rowNum: targetRow._rowNum,
        headers: ALLOWED_HEADERS,
        draftData,
        changedCols,
        previewUrl,
        previewType,
        rawText,
        idpelMismatchWarning,
      });
    } else {
      const nextRows = workingState.rows.map((r, i) =>
        i === targetIdx ? { ...r, _status: 'filled', data: draftData } : r
      );
      const nextState = { ...workingState, rows: nextRows };
      setSheetState(nextState);
      await persistIfAutoSave(nextState);
      moveToNextEmpty(nextRows, targetIdx);
      showToast(`Baris #${targetRow._rowNum} diisi (${changedCols.length} kolom).`);
    }
  };

  const handleProcessFiles = async (files) => {
    if (!files || files.length === 0) return;

    setLoading(true);
    try {
      if (files.length === 1) {
        const file = files[0];
        setStatusText(`Membaca ${file.name}...`);
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const previewUrl = URL.createObjectURL(file);
        const rawText = isPdf
          ? await extractTextFromPDF(file, setStatusText)
          : await extractTextFromImage(file, setStatusText);

        await applyExtractedData(rawText, previewUrl, isPdf ? 'pdf' : 'image', file.name);
        return;
      }

      setBatchSummary(null);
      const { nextState, summary } = await processBatchFiles({
        files,
        sheetState,
        selectedKeys,
        onProgress: setStatusText,
      });

      setSheetState(nextState);
      setBatchSummary(summary);
      await persistIfAutoSave(nextState);

      const firstEmpty = nextState.rows.findIndex((r) => r._status === 'empty');
      if (firstEmpty !== -1) setActiveRowIndex(firstEmpty);

      showToast(
        `Selesai ${summary.total} file! Update: ${summary.updated}, Baru: ${summary.added}.`
      );
    } catch (err) {
      alert(`Gagal memproses file: ${err.message}`);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleProcessRawText = async (text) => {
    setLoading(true);
    setStatusText('Memetakan 8 kolom...');
    try {
      await applyExtractedData(text, '', 'text', '');
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleOpenEditModal = (rowIdx) => {
    const row = sheetState.rows[rowIdx];
    if (!row) return;
    setModalState({
      title: 'Edit Manual Baris Excel',
      rowIndex: rowIdx,
      rowNum: row._rowNum,
      headers: ALLOWED_HEADERS,
      draftData: { ...row.data },
      changedCols: [],
      previewUrl: '',
      previewType: '',
      rawText: '',
      idpelMismatchWarning: '',
    });
  };

  const handleSaveModal = async (rowIdx, updatedData) => {
    const nextRows = sheetState.rows.map((r, i) =>
      i === rowIdx ? { ...r, _status: 'filled', data: updatedData } : r
    );
    const nextState = { ...sheetState, rows: nextRows };
    setSheetState(nextState);
    setModalState(null);
    await persistIfAutoSave(nextState);
    moveToNextEmpty(nextRows, rowIdx);
    showToast(`Baris #${nextRows[rowIdx]._rowNum} berhasil disimpan!`);
  };

  const activeRow = sheetState.rows[activeRowIndex];
  const targetLabel = activeRow
    ? `Baris #${activeRow._rowNum} (${activeRow.data.Idpel || '-'})`
    : 'Otomatis sesuai IDPEL';

  return (
    <div className="app-shell">
      <TopHeader
        hasAutoSave={Boolean(fileHandle)}
        lastSavedAt={lastSavedAt}
        hasRows={sheetState.rows.length > 0}
        onOpenAutoSave={handleOpenAutoSave}
        onOpenRegularExcel={handleOpenRegularExcel}
        onAutoFix={handleAutoFix}
        onDownload={() => downloadExcelFile(sheetState)}
        onOpenHelp={() => setShowHelp(true)}
      />

      {toast && <div className="toast-bar">{toast}</div>}

      <div className="page-container">
        <WorkflowStepper rows={sheetState.rows} />

        <main className="workspace-grid">
          <div className="left-col">
            <PasteDropZone
              loading={loading}
              statusText={statusText}
              targetLabel={targetLabel}
              onProcessFiles={handleProcessFiles}
              onProcessRawText={handleProcessRawText}
            />

            <QueueNavigator
              rows={sheetState.rows}
              activeRowIndex={activeRowIndex}
              idpelCol="Idpel"
              namaCol="Nama"
              alamatCol="Alamat"
              autoCopyNext={autoCopyNext}
              onToggleAutoCopy={setAutoCopyNext}
              onSelectIndex={setActiveRowIndex}
              onCopyIdpel={copyToClipboard}
              onSkipActive={() => handleSkipRow(activeRowIndex)}
            />

            <ModeSelector
              selectedKeys={selectedKeys}
              verifyBeforeApply={verifyBeforeApply}
              onToggleKey={handleToggleKey}
              onToggleVerify={setVerifyBeforeApply}
            />
          </div>

          <div className="right-col">
            <BatchSummaryBanner
              summary={batchSummary}
              onEditRow={handleOpenEditModal}
              onClose={() => setBatchSummary(null)}
            />

            <ExcelDataTable
              sheetState={sheetState}
              activeRowIndex={activeRowIndex}
              hasAutoSave={Boolean(fileHandle)}
              onSelectTarget={setActiveRowIndex}
              onEditRow={handleOpenEditModal}
              onSkipRow={handleSkipRow}
              onDeleteRow={handleDeleteRow}
              onCopyIdpel={copyToClipboard}
              onAddManualRow={handleAddManualRow}
              onOpenAutoSave={handleOpenAutoSave}
              onOpenRegularExcel={handleOpenRegularExcel}
            />
          </div>
        </main>
      </div>

      <RowEditModal
        modalState={modalState}
        onChangeValue={(col, val) =>
          setModalState((prev) => ({
            ...prev,
            draftData: { ...prev.draftData, [col]: val },
          }))
        }
        onSave={handleSaveModal}
        onClose={() => setModalState(null)}
      />

      <HelpModal open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
