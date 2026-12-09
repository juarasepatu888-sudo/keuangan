/**
 * Utilitas OCR untuk membaca nominal pembayaran (Rupiah) dari foto bukti transaksi
 * (screenshot m-banking, e-wallet, maupun foto struk cetak) langsung di browser.
 */

let workerPromise = null;

async function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const Tesseract = await import('tesseract.js');
      const createWorker = Tesseract.createWorker || (Tesseract.default && Tesseract.default.createWorker);
      if (!createWorker) {
        throw new Error('Tesseract.createWorker tidak tersedia.');
      }
      // Gunakan eng (+ ind jika diperlukan, eng sudah sangat andal untuk angka & kata Rp/IDR/Total)
      const worker = await createWorker('eng');
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/**
 * Siapkan gambar agar kontras teks angka lebih jelas bagi OCR
 * (grayscale + sedikit penguatan kontras, ukuran maks 1400px).
 */
function preprocessImageForOcr(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        try {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // Grayscale + tingkatkan kontras ringan
          const imgData = ctx.getImageData(0, 0, width, height);
          const data = imgData.data;
          const contrast = 1.25;
          const intercept = 128 * (1 - contrast);
          for (let i = 0; i < data.length; i += 4) {
            const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const adj = Math.max(0, Math.min(255, gray * contrast + intercept));
            data[i] = adj;
            data[i + 1] = adj;
            data[i + 2] = adj;
          }
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          resolve(file);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Parsing string angka rupiah seperti "Rp 1.350.000,00" atau "IDR 1,350,000.00" -> 1350000.
 */
function parseIndonesianMoneyToken(rawToken) {
  if (!rawToken) return 0;
  let cleaned = rawToken.trim().replace(/^Rp\.?\s*|^IDR\s*/i, '');
  cleaned = cleaned.replace(/,-$/, '');

  // Buang 2 digit desimal sen di akhir (",00" atau ".00") agar tidak ikut jadi ribuan
  cleaned = cleaned.replace(/[.,]\d{2}$/, '');

  // Sisakan hanya digit
  const digits = cleaned.replace(/[^\d]/g, '');
  if (!digits) return 0;

  const num = parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Ekstrak nominal transaksi paling mungkin dari teks hasil OCR bukti transfer / struk.
 * @param {string} rawText
 * @returns {{ amount: number, matchedLine: string } | null}
 */
export function extractNominalFromReceiptText(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const positiveKeywords = [
    { pattern: /total\s*(bayar|pembayaran|transfer|tagihan|transaksi|harga)?/i, weight: 45 },
    { pattern: /grand\s*total/i, weight: 45 },
    { pattern: /jumlah\s*(transfer|bayar|nominal)?/i, weight: 40 },
    { pattern: /nominal(\s*transfer)?/i, weight: 40 },
    { pattern: /\b(amount|subtotal|tagihan|dibayar)\b/i, weight: 30 }
  ];

  const negativeKeywords = [
    /no\.?\s*(ref|referensi|rek|rekening|va|virtual|kartu|hp|telp|trx|resi|order|inv)/i,
    /\b(rekening|saldo|admin|biaya\s*admin|tanggal|tgl|waktu|pukul|wib|wita|wit)\b/i
  ];

  const moneyRegex = /(?:Rp\.?\s*|IDR\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?(?:,-)?|(?:Rp\.?\s*|IDR\s*)\d{4,9}(?:[.,]\d{2})?(?:,-)?/gi;

  const candidates = [];

  lines.forEach((line, idx) => {
    const matches = line.match(moneyRegex);
    if (!matches) return;

    const isNegativeLine = negativeKeywords.some((rx) => rx.test(line));
    let lineKeywordWeight = 0;
    for (const kw of positiveKeywords) {
      if (kw.pattern.test(line)) {
        lineKeywordWeight = Math.max(lineKeywordWeight, kw.weight);
      }
    }

    // Jika baris sebelumnya menyebut "Total" / "Nominal" dan baris ini hanya berisi angka
    if (lineKeywordWeight === 0 && idx > 0) {
      const prevLine = lines[idx - 1];
      for (const kw of positiveKeywords) {
        if (kw.pattern.test(prevLine)) {
          lineKeywordWeight = Math.max(lineKeywordWeight, kw.weight - 10);
        }
      }
    }

    matches.forEach((token) => {
      const amount = parseIndonesianMoneyToken(token);
      // Abaikan angka yang terlalu kecil (< Rp 1.000) atau tidak wajar (> Rp 1 Miliar)
      if (amount < 1000 || amount > 1000000000) return;

      let score = lineKeywordWeight;
      if (/^(?:Rp|IDR)/i.test(token.trim())) score += 35;
      if (/[.,]\d{3}/.test(token)) score += 15; // punya pemisah ribuan jelas
      if (amount % 100 === 0) score += 10; // nominal rupiah umumnya kelipatan 100/500/1000
      if (isNegativeLine) score -= 45;

      // Penalti jika deretan angka panjang tanpa pemisah ribuan dan tanpa Rp (rawan nomor HP/referensi)
      if (!/^(?:Rp|IDR)/i.test(token.trim()) && !/[.,]\d{3}/.test(token)) {
        score -= 30;
      }

      if (score > 0) {
        candidates.push({ amount, score, matchedLine: line });
      }
    });
  });

  if (candidates.length === 0) return null;

  // Urutkan: skor tertinggi dulu, lalu nominal terbesar
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.amount - a.amount;
  });

  return {
    amount: candidates[0].amount,
    matchedLine: candidates[0].matchedLine
  };
}

/**
 * Jalankan OCR pada berkas foto bukti transaksi dan ekstrak nominal Rupiah-nya.
 * @param {File} file
 * @returns {Promise<{ amount: number, matchedLine: string, rawText: string } | null>}
 */
export async function readReceiptNominalFromFile(file) {
  if (!file) return null;
  const processedInput = await preprocessImageForOcr(file);
  const worker = await getOcrWorker();
  const { data } = await worker.recognize(processedInput);
  const rawText = (data && data.text) || '';
  const extracted = extractNominalFromReceiptText(rawText);
  if (!extracted) return null;
  return {
    ...extracted,
    rawText
  };
}
