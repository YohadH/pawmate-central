import React from "react";
import { useCMS } from "@/contexts/CMSContext";
import { Eye, EyeOff, Settings, LogOut } from "lucide-react";
import { Link } from "react-router-dom";

const EditorToolbar: React.FC = () => {
  const { isAdmin, isEditorMode, setIsEditorMode, logout } = useCMS();

  if (!isAdmin) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] bg-foreground text-background rounded-full px-4 py-2 flex items-center gap-3 shadow-2xl border border-border/50">
      <span className="text-xs font-display font-semibold px-2">CMS</span>

      <button
        onClick={() => setIsEditorMode(!isEditorMode)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
          isEditorMode
            ? "bg-accent text-accent-foreground"
            : "bg-background/20 text-background hover:bg-background/30"
        }`}
      >
        {isEditorMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        {isEditorMode ? "כיבוי עריכה" : "הפעלת עריכה"}
      </button>

      <Link
        to="/admin"
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-background/20 text-background hover:bg-background/30 transition-colors"
      >
        <Settings className="w-3.5 h-3.5" />
        ניהול
      </Link>

      <button
        onClick={logout}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-destructive/80 text-destructive-foreground hover:bg-destructive transition-colors"
      >
        <LogOut className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default EditorToolbar;
