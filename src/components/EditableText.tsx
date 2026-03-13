import React, { useState, useRef, useEffect } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { Pencil, Check, X } from "lucide-react";

interface EditableTextProps {
  contentKey: string;
  fallback: string;
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  multiline?: boolean;
}

const EditableText: React.FC<EditableTextProps> = ({
  contentKey,
  fallback,
  as: Tag = "span",
  className = "",
  multiline = false,
}) => {
  const { isEditorMode, getContent, setContent } = useCMS();
  const value = getContent(contentKey, fallback);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  const save = async () => {
    await setContent(contentKey, draft);
    setEditing(false);
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (!isEditorMode) {
    return <Tag className={className}>{value}</Tag>;
  }

  if (editing) {
    return (
      <div className="relative inline-flex items-center gap-1 w-full">
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") cancel(); }}
            className="w-full rounded border border-accent bg-card p-2 text-foreground text-sm resize-y min-h-[60px]"
            dir="rtl"
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") cancel();
            }}
            className="w-full rounded border border-accent bg-card p-1 px-2 text-foreground text-sm"
            dir="rtl"
          />
        )}
        <button onClick={save} className="p-1 rounded bg-accent text-accent-foreground hover:bg-accent/80">
          <Check className="w-4 h-4" />
        </button>
        <button onClick={cancel} className="p-1 rounded bg-muted text-muted-foreground hover:bg-muted/80">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <Tag
      className={`${className} relative cursor-pointer group`}
      onClick={() => setEditing(true)}
    >
      {value}
      <span className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-accent text-accent-foreground rounded-full p-1 shadow-md">
        <Pencil className="w-3 h-3" />
      </span>
    </Tag>
  );
};

export default EditableText;
