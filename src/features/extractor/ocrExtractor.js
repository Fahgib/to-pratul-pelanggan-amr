import Tesseract from 'tesseract.js';

export async function extractTextFromImage(imageSource, onProgress) {
  const result = await Tesseract.recognize(imageSource, 'ind+eng', {
    logger: (m) => {
      if (onProgress && m.status === 'recognizing text') {
        onProgress(`Membaca gambar (OCR): ${Math.round(m.progress * 100)}%`);
      }
    },
  });
  return result.data.text || '';
}
