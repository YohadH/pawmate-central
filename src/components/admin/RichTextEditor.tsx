import { useEffect, useMemo, useRef, useState } from "react";
import { Bold, Check, List, ListOrdered, Minus, PawPrint, Underline } from "lucide-react";

import { Button } from "@/components/ui/button";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

function normalizeHtml(value: string): string {
  return value?.trim() || "";
}

const toolbarActions = [
  { command: "bold", icon: Bold, label: "מודגש" },
  { command: "underline", icon: Underline, label: "קו תחתון" },
  { command: "unordered", icon: List, label: "רשימת בולטים" },
  { command: "ordered", icon: ListOrdered, label: "רשימה ממוספרת" },
  { command: "checklist", icon: Check, label: "רשימת וי" },
  { command: "pawlist", icon: PawPrint, label: "רשימת כפות" },
  { command: "insertHorizontalRule", icon: Minus, label: "קו מפריד" },
] as const;

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;
    const next = normalizeHtml(value);
    if (editorRef.current.innerHTML !== next) {
      editorRef.current.innerHTML = next;
    }
  }, [value]);

  const updateValue = () => {
    onChange(normalizeHtml(editorRef.current?.innerHTML || ""));
  };

  const updateListClass = (className: string | null) => {
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    const target = (anchorNode instanceof HTMLElement ? anchorNode : anchorNode?.parentElement)?.closest("ul,ol");
    if (!target) return;
    target.classList.remove("check-list", "paw-list");
    if (className) target.classList.add(className);
  };

  const applyCommand = (command: string) => {
    editorRef.current?.focus();
    document.execCommand("styleWithCSS", false, "false");

    if (command === "unordered") {
      document.execCommand("insertUnorderedList", false);
      updateListClass(null);
    } else if (command === "ordered") {
      document.execCommand("insertOrderedList", false);
    } else if (command === "checklist") {
      document.execCommand("insertUnorderedList", false);
      updateListClass("check-list");
    } else if (command === "pawlist") {
      document.execCommand("insertUnorderedList", false);
      updateListClass("paw-list");
    } else {
      document.execCommand(command, false);
    }

    updateValue();
  };

  const placeholderVisible = useMemo(
    () => !focused && !normalizeHtml(value).replace(/<[^>]+>/g, "").trim(),
    [focused, value],
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap gap-2 border-b border-border bg-muted/40 p-3">
        {toolbarActions.map((action) => {
          const Icon = action.icon;
          return (
            <Button key={action.command} type="button" variant="soft" size="sm" onClick={() => applyCommand(action.command)}>
              <Icon className="h-4 w-4" />
              {action.label}
            </Button>
          );
        })}
      </div>

      <div className="relative">
        {placeholderVisible && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-4 text-sm text-muted-foreground">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          className="wysiwyg-editor min-h-[260px] bg-background p-4 text-sm text-foreground focus:outline-none"
          dir="rtl"
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            updateValue();
          }}
          onInput={updateValue}
        />
      </div>
    </div>
  );
};

export default RichTextEditor;
