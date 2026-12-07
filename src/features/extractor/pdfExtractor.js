import * as pdfjsLib from 'pdfjs-dist';
import { extractTextFromImage } from './ocrExtractor';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href;

export async function extractTextFromPDF(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let allLines = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    if (onProgress) onProgress(`Membaca PDF halaman ${pageNum}/${pdf.numPages}...`);
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const rows = [];
    const tolerance = 5;

    for (const item of textContent.items) {
      const str = item.str.trim();
      if (!str) continue;

      // Abaikan teks watermark miring/diagonal (skewX / skewY tidak nol)
      const skewY = Math.abs(item.transform[1] || 0);
      const skewX = Math.abs(item.transform[2] || 0);
      if (skewY > 0.1 || skewX > 0.1) continue;

      const x = item.transform[4];
      const y = item.transform[5];

      let row = rows.find((r) => Math.abs(r.y - y) <= tolerance);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, str });
    }

    rows.sort((a, b) => b.y - a.y);
    const pageLines = rows.map((r) =>
      r.items
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str)
        .join(' ')
    );

    allLines = allLines.concat(pageLines);
  }

  const combinedText = allLines.join('\n').trim();

  if (combinedText.length < 40) {
    if (onProgress) onProgress('PDF berupa gambar, beralih ke OCR...');
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return await extractTextFromImage(canvas.toDataURL('image/png'), onProgress);
  }

  return combinedText;
}
