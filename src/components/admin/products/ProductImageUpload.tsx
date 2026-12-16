import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface ProductImageValue {
  /** Data URL shown in the preview. */
  src: string;
  fileName: string;
}

export interface ProductImageUploadProps {
  value: ProductImageValue | null;
  onChange: (value: ProductImageValue | null) => void;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Image picker with preview, drag-and-drop and file checks. Upload comes later. */
export function ProductImageUpload({ value, onChange }: ProductImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const acceptFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`This image is ${formatFileSize(file.size)}. Use an image up to 2 MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setError('Could not read the image. Try another file.');
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setError(null);
        onChange({ src: reader.result, fileName: file.name });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0]);
    // Allow choosing the same file again after a remove.
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const removeImage = () => {
    setError(null);
    onChange(null);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink">Product image</span>

      <input
        ref={inputRef}
        id="product-image-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleInputChange}
      />

      {value ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center">
          <img
            src={value.src}
            alt="Product image preview"
            className="h-24 w-24 shrink-0 rounded-md border border-border bg-white object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink" title={value.fileName || 'Product image'}>
              {value.fileName || 'Product image'}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Preview only. Image storage connects in the next stage.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => inputRef.current?.click()}
              >
                Choose another
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={removeImage}
              >
                Remove image
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors',
            dragging ? 'border-brand-500 bg-brand-50' : 'border-border-strong bg-surface',
          )}
        >
          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm text-ink-soft">Drag an image here, or choose a file.</p>
          <p className="mt-1 text-xs text-ink-muted">JPEG, PNG or WebP. Up to 2 MB.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => inputRef.current?.click()}
          >
            Upload image
          </Button>
          <p className="mt-3 text-xs text-ink-muted">
            The preview stays in this browser for now. Image storage connects in the next stage.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
