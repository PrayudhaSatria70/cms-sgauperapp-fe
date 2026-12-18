export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB — sesuai validasi R2 BE (sga-profile, ukm-profile, cakfest)

export interface ConvertedWebpResult {
  file: File;
  previewUrl: string;
  contentType: "image/webp";
  fileSizeBytes: number;
}

/**
 * Mengonversi file gambar (PNG/JPEG/WebP/AVIF) di client ke `image/webp`
 * dengan ukuran <= 2MB agar kompatibel dengan kontrak presigned upload BE.
 */
export async function convertImageToWebp(file: File, maxDimension = 1600): Promise<ConvertedWebpResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }

  // Jika sudah webp & <= 2MB, tetap siapkan data URL untuk preview mock yang persisten
  if (file.type === "image/webp" && file.size <= MAX_IMAGE_BYTES) {
    const previewUrl = await readFileAsDataUrl(file);
    return {
      file,
      previewUrl,
      contentType: "image/webp",
      fileSizeBytes: file.size,
    };
  }

  const img = await loadImage(file);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung Canvas 2D untuk konversi gambar.");
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.88;
  let blob = await canvasToBlob(canvas, "image/webp", quality);

  while (blob.size > MAX_IMAGE_BYTES && quality > 0.45) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, "image/webp", quality);
  }

  if (blob.size > MAX_IMAGE_BYTES) {
    throw new Error("Ukuran gambar setelah kompresi WebP masih melebihi batas 2 MB.");
  }

  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const convertedFile = new File([blob], `${baseName}.webp`, { type: "image/webp" });
  const previewUrl = await readFileAsDataUrl(convertedFile);

  return {
    file: convertedFile,
    previewUrl,
    contentType: "image/webp",
    fileSizeBytes: convertedFile.size,
  };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal memuat file gambar."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Konversi gambar ke WebP gagal."));
        else resolve(blob);
      },
      type,
      quality,
    );
  });
}

function readFileAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca preview gambar."));
    reader.readAsDataURL(blob);
  });
}
