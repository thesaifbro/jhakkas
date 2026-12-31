import { X, Image as ImageIcon } from "lucide-react";

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  folder?: string;
  bucket?: string;
}

export function ImageUpload({ value, onChange, label = "Image" }: ImageUploadProps) {
  return (
    <div>
      <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
        {label}
      </label>

      {value ? (
        <div className="relative inline-block group">
          <img src={value} alt="" className="w-32 h-40 object-cover border border-border" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
            aria-label="Remove image"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="w-32 h-40 border-2 border-dashed border-border flex items-center justify-center text-muted-foreground">
          <ImageIcon size={24} strokeWidth={1.5} />
        </div>
      )}

      <div className="mt-2 flex items-center gap-2">
        <ImageIcon size={12} className="text-muted-foreground/50 flex-shrink-0" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste image URL (https://...)"
          className="flex-1 px-2 py-1.5 border border-border text-xs focus:outline-none focus:border-gold bg-background"
        />
      </div>
    </div>
  );
}
