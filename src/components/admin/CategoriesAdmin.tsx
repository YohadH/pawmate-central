import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Trash2, Plus, Pencil, X } from "lucide-react";
import {
  getCategories, addCategory, updateCategory, deleteCategory,
  type ServiceCategory,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const CategoriesAdmin = () => {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<ServiceCategory>>({});
  const [isNew, setIsNew] = useState(false);

  const load = async () => { setCategories(await getCategories()); };
  useEffect(() => { load(); }, []);

  const startNew = () => {
    setDraft({ name: "", slug: "", searchMode: "region", isActive: true, order: categories.length + 1 });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (c: ServiceCategory) => {
    setDraft({ ...c });
    setIsNew(false);
    setEditing(c.id);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.name || !draft.slug) { toast.error("שם ו-slug חובה"); return; }
    if (isNew) {
      await addCategory(draft as Omit<ServiceCategory, "id">);
    } else {
      await updateCategory(editing!, draft);
    }
    await load();
    cancel();
    toast.success("קטגוריה נשמרה!");
  };

  const remove = async (id: string) => {
    await deleteCategory(id);
    await load();
    toast.success("קטגוריה נמחקה");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="font-display font-semibold text-lg text-foreground">📂 קטגוריות שירות ({categories.length})</h3>
          <p className="text-xs text-muted-foreground">קטגוריות מקצוע עם מצב חיפוש (עיר / אזור / שניהם)</p>
        </div>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />קטגוריה חדשה</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "קטגוריה חדשה" : "עריכת קטגוריה"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>שם</label><input value={draft.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug</label><input value={draft.slug || ""} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div>
              <label className={labelCls}>מצב חיפוש</label>
              <select value={draft.searchMode || "region"} onChange={(e) => setDraft({ ...draft, searchMode: e.target.value as ServiceCategory["searchMode"] })} className={inputCls}>
                <option value="city">עיר</option>
                <option value="region">אזור</option>
                <option value="both">שניהם</option>
              </select>
            </div>
            <div><label className={labelCls}>סוג אב (אופציונלי)</label><input value={draft.parentType || ""} onChange={(e) => setDraft({ ...draft, parentType: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>סדר</label><input type="number" value={draft.order || 0} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch checked={draft.isActive !== false} onCheckedChange={(v) => setDraft({ ...draft, isActive: v })} />
            <span className="text-sm text-foreground">פעיל</span>
          </label>
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {categories.sort((a, b) => a.order - b.order).map((c) => (
          <div key={c.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full shrink-0 ${c.isActive ? "bg-green-500" : "bg-muted-foreground"}`} />
            <div className="flex-1 min-w-0">
              <p className="font-display font-medium text-foreground text-sm">{c.name}</p>
              <p className="text-xs text-muted-foreground">
                חיפוש: {c.searchMode === "city" ? "עיר" : c.searchMode === "region" ? "אזור" : "שניהם"} · סדר {c.order}
                {c.parentType ? ` · סוג: ${c.parentType}` : ""}
              </p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button variant="ghost" size="sm" onClick={() => startEdit(c)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(c.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CategoriesAdmin;
