import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Save, Trash2, Plus, Pencil, X } from "lucide-react";
import {
  getTags, addTag, updateTag, deleteTag,
  getBehaviorTags, addBehaviorTag, deleteBehaviorTag,
  type ProfessionalTag, type BehaviorTag,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const TagsAdmin = () => {
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [behaviorTags, setBehaviorTags] = useState<BehaviorTag[]>([]);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState<Partial<ProfessionalTag>>({});
  const [isNewTag, setIsNewTag] = useState(false);
  const [newBehavior, setNewBehavior] = useState({ name: "", slug: "" });

  const load = async () => {
    const [t, b] = await Promise.all([getTags(), getBehaviorTags()]);
    setTags(t);
    setBehaviorTags(b);
  };

  useEffect(() => { load(); }, []);

  // Professional tags
  const startNewTag = () => {
    setTagDraft({ name: "", slug: "" });
    setIsNewTag(true);
    setEditingTag("__new__");
  };

  const startEditTag = (t: ProfessionalTag) => {
    setTagDraft({ ...t });
    setIsNewTag(false);
    setEditingTag(t.id);
  };

  const cancelTag = () => { setEditingTag(null); setIsNewTag(false); };

  const saveTag = async () => {
    if (!tagDraft.name || !tagDraft.slug) { toast.error("שם ו-slug חובה"); return; }
    if (isNewTag) {
      await addTag(tagDraft as Omit<ProfessionalTag, "id">);
    } else {
      await updateTag(editingTag!, tagDraft);
    }
    await load();
    cancelTag();
    toast.success("תגית נשמרה!");
  };

  const removeTag = async (id: string) => {
    await deleteTag(id);
    await load();
    toast.success("תגית נמחקה");
  };

  // Behavior tags
  const saveBehaviorTag = async () => {
    if (!newBehavior.name || !newBehavior.slug) { toast.error("שם ו-slug חובה"); return; }
    await addBehaviorTag(newBehavior);
    setNewBehavior({ name: "", slug: "" });
    await load();
    toast.success("תגית התנהגות נשמרה!");
  };

  const removeBehaviorTag = async (id: string) => {
    await deleteBehaviorTag(id);
    await load();
    toast.success("תגית התנהגות נמחקה");
  };

  return (
    <div className="space-y-8">
      {/* Professional Tags */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-display font-semibold text-lg text-foreground">🏷️ תגיות מקצועיות ({tags.length})</h3>
            <p className="text-xs text-muted-foreground">תגיות לסיווג נותני שירות</p>
          </div>
          <Button variant="cta" size="sm" onClick={startNewTag}><Plus className="w-4 h-4" />תגית חדשה</Button>
        </div>

        {editingTag && (
          <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className={labelCls}>שם</label><input value={tagDraft.name || ""} onChange={(e) => setTagDraft({ ...tagDraft, name: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Slug</label><input value={tagDraft.slug || ""} onChange={(e) => setTagDraft({ ...tagDraft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            </div>
            <div className="flex gap-2">
              <Button variant="cta" size="sm" onClick={saveTag}><Save className="w-4 h-4" />שמירה</Button>
              <Button variant="outline" size="sm" onClick={cancelTag}><X className="w-4 h-4" />ביטול</Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <div key={t.id} className="bg-card rounded-full border border-border px-3 py-1.5 flex items-center gap-2">
              <span className="text-sm text-foreground">{t.name}</span>
              <button onClick={() => startEditTag(t)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-3 h-3" /></button>
              <button onClick={() => removeTag(t.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Behavior Tags */}
      <div>
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">🐕 תגיות התנהגות ({behaviorTags.length})</h3>
        <p className="text-xs text-muted-foreground mb-4">בעיות התנהגות לפרופילי כלבים — משמשות להמלצות חכמות</p>

        <div className="flex gap-2 mb-4">
          <input value={newBehavior.name} onChange={(e) => setNewBehavior({ ...newBehavior, name: e.target.value })} className={`${inputCls} max-w-[200px]`} placeholder="שם" />
          <input value={newBehavior.slug} onChange={(e) => setNewBehavior({ ...newBehavior, slug: e.target.value })} className={`${inputCls} max-w-[200px]`} placeholder="slug" dir="ltr" />
          <Button variant="warm" size="sm" onClick={saveBehaviorTag}><Plus className="w-4 h-4" /></Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {behaviorTags.map((t) => (
            <div key={t.id} className="bg-card rounded-full border border-border px-3 py-1.5 flex items-center gap-2">
              <span className="text-sm text-foreground">{t.name}</span>
              <button onClick={() => removeBehaviorTag(t.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TagsAdmin;
