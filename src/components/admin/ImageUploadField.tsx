import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";
import { uploadCmsAsset } from "@/lib/storage";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  folder: string;
  placeholder?: string;
  onChange: (value: string) => void | Promise<void>;
  onUploadComplete?: (value: string) => Promise<void> | void;
  onClear?: () => Promise<void> | void;
}

export function ImageUploadField({
  label,
  value,
  folder,
  placeholder = "https://example.com/image.jpg",
  onChange,
  onUploadComplete,
  onClear,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const publicUrl = await uploadCmsAsset(file, folder);
      await onChange(publicUrl);
      await onUploadComplete?.(publicUrl);
      toast.success("Image uploaded successfully.");
    } catch (error) {
      logger.error("ImageUploadField.handleFileSelect", "Failed to upload image", {
        error,
        folder,
        label,
      });
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex gap-2 items-start">
        <div className="flex-1 space-y-2">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={inputCls}
            dir="ltr"
            placeholder={placeholder}
          />
          {value ? (
            <img
              src={value}
              alt={label}
              className="h-20 w-20 rounded-lg object-cover border border-border"
              onError={(event) => {
                (event.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            {isUploading ? "Uploading..." : "Upload"}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={async () => {
                await onChange("");
                await onClear?.();
              }}
            >
              <X className="w-4 h-4" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

interface MultiImageUploadFieldProps {
  label: string;
  values: string[];
  folder: string;
  onChange: (values: string[]) => void;
}

export function MultiImageUploadField({
  label,
  values,
  folder,
  onChange,
}: MultiImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadedUrls = await Promise.all(files.map((file) => uploadCmsAsset(file, folder)));
      onChange([...values, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} image${uploadedUrls.length === 1 ? "" : "s"} uploaded successfully.`);
    } catch (error) {
      logger.error("MultiImageUploadField.handleFileSelect", "Failed to upload images", {
        error,
        folder,
        label,
      });
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const updateValue = (index: number, nextValue: string) => {
    const nextValues = [...values];
    nextValues[index] = nextValue;
    onChange(nextValues);
  };

  const removeValue = (index: number) => {
    onChange(values.filter((_, currentIndex) => currentIndex !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label className={labelCls}>{label}</label>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            {isUploading ? "Uploading..." : "Upload images"}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {values.map((value, index) => (
          <div key={`${value}-${index}`} className="rounded-lg border border-border p-3">
            <div className="flex gap-2 items-start">
              <div className="flex-1 space-y-2">
                <input
                  value={value}
                  onChange={(event) => updateValue(index, event.target.value)}
                  className={inputCls}
                  dir="ltr"
                  placeholder="https://example.com/image.jpg"
                />
                {value ? (
                  <img
                    src={value}
                    alt={`${label} ${index + 1}`}
                    className="h-20 w-20 rounded-lg object-cover border border-border"
                    onError={(event) => {
                      (event.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : null}
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeValue(index)}>
                <X className="w-4 h-4" />
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...values, ""])}>
        <Upload className="w-4 h-4" />
        Add URL row
      </Button>
    </div>
  );
}
