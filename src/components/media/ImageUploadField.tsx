import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, CheckCircle2 } from "lucide-react";
import { convertImageToWebp } from "@/utils/image-webp";
import { cn } from "@/utils/cn";
import { Button, FieldError, Label } from "@/components/ui";

export interface ImageUploadValue {
  key: string;
  previewUrl: string;
  contentType: "image/webp";
  fileSizeBytes: number;
}

export function ImageUploadField({
  label,
  folder,
  value,
  onChange,
  required,
  helperText = "Otomatis dikonversi ke WebP (maks. 2 MB) sesuai kontrak R2 backend.",
}: {
  label: string;
  folder: string;
  value?: string | null;
  onChange: (result: ImageUploadValue | null) => void;
  required?: boolean;
  helperText?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ sizeKB: number } | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const converted = await convertImageToWebp(file);
      const key = `${folder}/${crypto.randomUUID()}.webp`;
      setMeta({ sizeKB: Math.round(converted.fileSizeBytes / 1024) });
      onChange({
        key,
        previewUrl: converted.previewUrl,
        contentType: converted.contentType,
        fileSizeBytes: converted.fileSizeBytes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses gambar.");
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <Label required={required}>{label}</Label>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface/60 p-3 sm:flex-row sm:items-center dark:bg-[#081A21]">
          <img
            src={value}
            alt={label}
            className="h-20 w-24 shrink-0 rounded-lg border border-border bg-white object-cover dark:bg-[#0D232B]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Siap disimpan (WebP)
              {meta ? <span className="font-normal text-navy/55 dark:text-[#9FC3CC]">· {meta.sizeKB} KB</span> : null}
            </div>
            <p className="mt-1 truncate text-[11px] text-navy/55 dark:text-[#9FC3CC]">Folder R2 target: {folder}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={processing}>
                Ganti Gambar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-red-50 hover:text-danger"
                onClick={() => {
                  setMeta(null);
                  onChange(null);
                }}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Hapus
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface/50 px-4 py-6 text-center transition hover:border-teal hover:bg-cyan/25 dark:bg-[#081A21]/80 cursor-pointer",
            processing && "opacity-60",
          )}
        >
          {processing ? (
            <Loader2 className="h-6 w-6 animate-spin text-teal" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-teal shadow-xs dark:bg-[#0D232B] dark:text-[#7CD7E8]">
              <ImagePlus className="h-5 w-5" />
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-navy dark:text-white">
              {processing ? "Mengonversi ke WebP..." : "Pilih atau unggah gambar"}
            </p>
            <p className="mt-0.5 text-xs text-navy/55 dark:text-[#9FC3CC]">{helperText}</p>
          </div>
        </button>
      )}
      <FieldError message={error ?? undefined} />
    </div>
  );
}
