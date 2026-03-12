import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Trash2, Plus, Pencil, X } from "lucide-react";
import {
  getFeatures, addFeature, updateFeature, deleteFeature,
  type PlatformFeature,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const inputTypes = [
  { value: "toggle", label: "טוגל (כן/לא)" },
  { value: "text", label: "טקסט" },
  { value: "number", label: "מספר" },
  { value: "url", label: "URL" },
  { value: "gallery", label: "גלריה" },
];

const FeaturesAdmin = () => {
  const [features, setFeatures] = useState<PlatformFeature[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<PlatformFeature>>({});
  const [isNew, setIsNew] = useState(false);

  const load = async () => { setFeatures(await getFeatures()); };
  useEffect(() => { load(); }, []);

  const startNew = () => {
    setDraft({ name: "", slug: "", description: "", inputType: "toggle", includedInBase: false, isActive: true, order: features.length + 1 });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (f: PlatformFeature) => {
    setDraft({ ...f });
    setIsNew(false);
    setEditing(f.id);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.name || !draft.slug) { toast.error("שם ו-slug חובה"); return; }
    if (isNew) {
      await addFeature(draft as Omit<PlatformFeature, "id">);
    } else {
      await updateFeature(editing!, draft);
    }
    await load();
    cancel();
    toast.success("תכונה נשמרה!");
  };

  const remove = async (id: string) => {
    await deleteFeature(id);
    await load();
    toast.success("תכונה נמחקה");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="font-display font-semibold text-lg text-foreground">תכונות ותוספים ({features.length})</h3>
          <p className="text-xs text-muted-foreground">הגדירו אילו תכונות קיימות במערכת, מה כלול בבסיס ומה אופציונלי</p>
        </div>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />תכונה חדשה</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "תכונה חדשה" : "עריכת תכונה"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>שם</label><input value={draft.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug</label><input value={draft.slug || ""} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div>
              <label className={labelCls}>סוג קלט</label>
              <select value={draft.inputType || "toggle"} onChange={(e) => setDraft({ ...draft, inputType: e.target.value as PlatformFeature["inputType"] })} className={inputCls}>
                {inputTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>סדר</label><input type="number" value={draft.order || 0} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>תיאור</label><textarea value={draft.description || ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={`${inputCls} min-h-[60px]`} /></div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={draft.includedInBase || false} onCheckedChange={(v) => setDraft({ ...draft, includedInBase: v })} />
              <span className="text-sm text-foreground">כלול בפרופיל בסיסי</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={draft.isActive !== false} onCheckedChange={(v) => setDraft({ ...draft, isActive: v })} />
              <span className="text-sm text-foreground">פעיל במערכת</span>
            </label>
          </div>
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {features.sort((a, b) => a.order - b.order).map((f) => (
          <div key={f.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full shrink-0 ${f.isActive ? "bg-green-500" : "bg-muted-foreground"}`} />
            <div className="flex-1 min-w-0">
              <p className="font-display font-medium text-foreground text-sm">{f.name}</p>
              <p className="text-xs text-muted-foreground">
                {f.includedInBase ? "כלול בבסיס" : "תוסף"} · {f.inputType} · סדר {f.order}
              </p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button variant="ghost" size="sm" onClick={() => startEdit(f)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(f.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FeaturesAdmin;
