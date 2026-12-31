import { X, Video as VideoIcon } from "lucide-react";

interface VideoUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  folder?: string;
  /** Max size in MB. Default 50MB. */
  maxSizeMB?: number;
}

export function VideoUpload({ value, onChange, label = "Video" }: VideoUploadProps) {
  return (
    <div>
      <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
        {label}
      </label>

      {value ? (
        <div className="relative inline-block group">
          <video
            src={value}
            className="w-64 h-40 object-cover border border-border bg-secondary"
            muted
            playsInline
            preload="metadata"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
            aria-label="Remove video"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="w-64 h-40 border-2 border-dashed border-border flex items-center justify-center text-muted-foreground">
          <VideoIcon size={22} strokeWidth={1.5} />
        </div>
      )}

      <div className="mt-2 flex items-center gap-2">
        <VideoIcon size={12} className="text-muted-foreground/50 flex-shrink-0" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste video URL (.mp4, .webm)"
          className="flex-1 px-2 py-1.5 border border-border text-xs focus:outline-none focus:border-gold bg-background"
        />
      </div>
    </div>
  );
}
