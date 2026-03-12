import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Trash2, Plus, Pencil, X, Star } from "lucide-react";
import {
  getReviews, addReview, updateReview, deleteReview,
  getProviders,
  type ProviderReview, type MarketplaceProvider,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const ReviewsAdmin = () => {
  const [reviews, setReviews] = useState<ProviderReview[]>([]);
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<ProviderReview>>({});
  const [isNew, setIsNew] = useState(false);
  const [filterProvider, setFilterProvider] = useState("");

  const load = async () => {
    const [r, p] = await Promise.all([getReviews(), getProviders()]);
    setReviews(r);
    setProviders(p);
  };

  useEffect(() => { load(); }, []);

  const startNew = () => {
    setDraft({ providerId: "", reviewerName: "", rating: 5, text: "", date: new Date().toISOString().split("T")[0], published: true });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (r: ProviderReview) => {
    setDraft({ ...r });
    setIsNew(false);
    setEditing(r.id);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.providerId || !draft.reviewerName || !draft.text) {
      toast.error("נותן שירות, שם מבקר וטקסט הם חובה");
      return;
    }
    if (isNew) {
      await addReview(draft as Omit<ProviderReview, "id">);
    } else {
      await updateReview(editing!, draft);
    }
    await load();
    cancel();
    toast.success("ביקורת נשמרה!");
  };

  const remove = async (id: string) => {
    await deleteReview(id);
    await load();
    toast.success("ביקורת נמחקה");
  };

  const togglePublished = async (id: string, published: boolean) => {
    await updateReview(id, { published });
    await load();
    toast.success(published ? "ביקורת פורסמה" : "ביקורת הוסתרה");
  };

  const filteredReviews = filterProvider
    ? reviews.filter((r) => r.providerId === filterProvider)
    : reviews;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-semibold text-lg text-foreground">⭐ ביקורות ({reviews.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />ביקורת חדשה</Button>
      </div>

      {/* Filter by provider */}
      <div className="mb-4">
        <select value={filterProvider} onChange={(e) => setFilterProvider(e.target.value)} className={`${inputCls} max-w-xs`}>
          <option value="">כל נותני השירות</option>
          {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "ביקורת חדשה" : "עריכת ביקורת"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>נותן שירות *</label>
              <select value={draft.providerId || ""} onChange={(e) => setDraft({ ...draft, providerId: e.target.value })} className={inputCls}>
                <option value="">בחרו נותן שירות</option>
                {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>שם המבקר *</label><input value={draft.reviewerName || ""} onChange={(e) => setDraft({ ...draft, reviewerName: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>דירוג</label>
              <div className="flex gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setDraft({ ...draft, rating: n })}>
                    <Star className={`w-6 h-6 ${n <= (draft.rating || 0) ? "text-cta fill-cta" : "text-muted-foreground"}`} />
                  </button>
                ))}
              </div>
            </div>
            <div><label className={labelCls}>תאריך</label><input type="date" value={draft.date || ""} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>טקסט *</label><textarea value={draft.text || ""} onChange={(e) => setDraft({ ...draft, text: e.target.value })} className={`${inputCls} min-h-[80px]`} /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch checked={draft.published !== false} onCheckedChange={(v) => setDraft({ ...draft, published: v })} />
            <span className="text-sm text-foreground">מפורסם</span>
          </label>
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {filteredReviews.map((r) => {
          const provider = providers.find((p) => p.id === r.providerId);
          return (
            <div key={r.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-display font-medium text-foreground text-sm">{r.reviewerName}</p>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < r.rating ? "text-cta fill-cta" : "text-muted-foreground"}`} />
                    ))}
                  </div>
                  {!r.published && <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">מוסתר</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{provider?.name || "לא ידוע"} · {r.date}</p>
                <p className="text-xs text-foreground mt-0.5 line-clamp-1">{r.text}</p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => togglePublished(r.id, !r.published)}>
                  {r.published ? "הסתר" : "פרסם"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => startEdit(r)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(r.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReviewsAdmin;
