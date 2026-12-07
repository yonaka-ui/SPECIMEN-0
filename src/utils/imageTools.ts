/**
 * Compresses an uploaded image file on the client using Canvas
 * so cover images fit comfortably inside LocalStorage.
 */
export function compressImageFile(
  file: File,
  maxWidth = 720,
  maxHeight = 1024,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('画像ファイル（JPEG / PNG / WebP）を選択してください。'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像のデコードに失敗しました。'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvasコンテキストの取得に失敗しました。'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts a curated dominant hex color from an image source (data URL or local asset).
 */
export function extractDominantColor(imageSrc: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('画像から色を抽出できませんでした。'));
    img.onload = () => {
      try {
        const size = 36;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('#1F1F1F');
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Build quantized color buckets favoring expressive editorial tones
        const buckets = new Map<
          string,
          { count: number; rSum: number; gSum: number; bSum: number; score: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;
          const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          // Quantize to 24-step grid
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          // Slight preference for non-pure-white background pixels when saturated colors exist
          const isPaperBg = luminance > 0.9 && saturation < 0.08;
          const weight = isPaperBg ? 0.25 : 1 + saturation * 2.2;

          const current = buckets.get(key) ?? { count: 0, rSum: 0, gSum: 0, bSum: 0, score: 0 };
          current.count += 1;
          current.rSum += r;
          current.gSum += g;
          current.bSum += b;
          current.score += weight;
          buckets.set(key, current);
        }

        let best: { count: number; rSum: number; gSum: number; bSum: number; score: number } | null =
          null;
        for (const bucket of buckets.values()) {
          if (!best || bucket.score > best.score) {
            best = bucket;
          }
        }

        if (!best || best.count === 0) {
          resolve('#1F1F1F');
          return;
        }

        const r = Math.round(best.rSum / best.count);
        const g = Math.round(best.gSum / best.count);
        const b = Math.round(best.bSum / best.count);
        resolve(rgbToHex(r, g, b));
      } catch {
        resolve('#1F1F1F');
      }
    };
    img.src = imageSrc;
  });
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`.toUpperCase();
}

/**
 * Returns WCAG-compliant text color (#111111 or #F5F5F2) for any arbitrary spine/swatch hex color.
 */
export function getContrastTextColor(hex: string): '#111111' | '#F5F5F2' {
  const clean = hex.replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return '#111111';
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.36 ? '#111111' : '#F5F5F2';
}

export function isLightColor(hex: string): boolean {
  return getContrastTextColor(hex) === '#111111';
}
