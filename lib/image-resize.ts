/** 업로드 전에 브라우저에서 사진을 줄인다. 줄이지 못하면 원본을 그대로 돌려준다. */

const JPEG_QUALITY = 0.85;
/** iOS Safari canvas 한도(약 16.7M 픽셀) 아래로 둔다. */
const MAX_CANVAS_PIXELS = 16_000_000;
/** 이보다 작은 파일은 가로가 이미 작으면 다시 저장하지 않는다. */
const SKIP_BELOW_BYTES = 1024 * 1024;

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function resizeImageForUpload(file: File, maxWidth: number): Promise<File> {
  if (!['image/jpeg', 'image/png'].includes(file.type)) return file;

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const { width, height } = bitmap;
    const scale = Math.min(1, maxWidth / width, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));

    if (scale === 1 && file.size <= SKIP_BELOW_BYTES) {
      bitmap.close();
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // 투명한 부분이 있는 PNG만 PNG로 두고, 나머지는 JPEG로 저장한다.
    const keepPng = file.type === 'image/png' && hasTransparency(ctx, canvas.width, canvas.height);
    if (!keepPng && file.type === 'image/png') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const type = keepPng ? 'image/png' : 'image/jpeg';
    const blob = await toBlob(canvas, type, keepPng ? undefined : JPEG_QUALITY);
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.${keepPng ? 'png' : 'jpg'}`, { type });
  } catch (error) {
    console.warn('Image resize failed, uploading original:', error);
    return file;
  }
}
