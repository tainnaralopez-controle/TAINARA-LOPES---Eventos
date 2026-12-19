export const MEDIA_LIMITS = {
  MAX_RAW_FILE_BYTES: 15 * 1024 * 1024,
  ADMIN_MEDIA_MAX_CHARS: 290_000,
  REVIEW_PHOTO_MAX_CHARS: 190_000,
  REVIEW_MAX_PHOTOS: 3,
} as const;

export function buildMediaToken(mediaId: string): string {
  return `media:${mediaId}`;
}

export function extractMediaIdFromToken(value: string): string | null {
  const trimmed = value.trim();
  const match = /^media:([a-zA-Z0-9_-]+)$/.exec(trimmed);
  return match ? match[1] : null;
}

export function resolveMediaSource(
  value: string,
  mediaMap: Record<string, string>,
): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const mediaId = extractMediaIdFromToken(trimmed);
  if (mediaId) {
    return mediaMap[mediaId] ?? '';
  }
  return trimmed;
}

export function sanitizeMediaLabel(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, '').trim();
  const cleaned = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Fotografia enviada';
  return cleaned.slice(0, 80);
}

export function isAllowedCompressedImageDataUrl(
  value: string,
  maxChars: number,
): boolean {
  if (value.length < 20 || value.length > maxChars) return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function loadHtmlImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Não foi possível abrir o arquivo de imagem selecionado.'));
    img.src = objectUrl;
  });
}

export async function compressImageFile(
  file: File,
  options?: { maxDimension?: number; maxChars?: number },
): Promise<{ dataUrl: string; label: string }> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Selecione apenas arquivos de imagem (JPG, PNG ou WebP).');
  }
  if (file.size > MEDIA_LIMITS.MAX_RAW_FILE_BYTES) {
    throw new Error('A imagem excede o limite de 15 MB. Escolha uma foto menor.');
  }

  const maxChars = options?.maxChars ?? MEDIA_LIMITS.ADMIN_MEDIA_MAX_CHARS;
  const initialMaxDim = options?.maxDimension ?? 1080;
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadHtmlImage(objectUrl);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error('Imagem inválida ou vazia.');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Navegador sem suporte ao processamento da imagem.');
    }

    const dimensions = Array.from(
      new Set([
        initialMaxDim,
        Math.round(initialMaxDim * 0.8),
        760,
        580,
      ]),
    );
    const qualities = [0.84, 0.74, 0.64, 0.52];

    for (const dim of dimensions) {
      const scale = Math.min(1, dim / Math.max(naturalWidth, naturalHeight));
      const targetW = Math.max(1, Math.round(naturalWidth * scale));
      const targetH = Math.max(1, Math.round(naturalHeight * scale));
      canvas.width = targetW;
      canvas.height = targetH;

      // Paint subtle white backing before JPEG conversion so transparent PNGs stay crisp
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualities) {
        const candidate = canvas.toDataURL('image/jpeg', quality);
        if (candidate.length <= maxChars) {
          return {
            dataUrl: candidate,
            label: sanitizeMediaLabel(file.name),
          };
        }
      }
    }

    throw new Error(
      'Não foi possível comprimir a imagem o suficiente para publicação. Tente outra fotografia.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
