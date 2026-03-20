import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Trash2, Plus, Pencil, X, Users, BadgeCheck, Sparkles, Eye, EyeOff } from "lucide-react";
import { ImageUploadField, MultiImageUploadField } from "@/components/admin/ImageUploadField";
import {
  getProviders, addProvider, updateProvider, deleteProvider,
  getCategories, getTags, getFeatures,
  type MarketplaceProvider, type ServiceCategory, type ProfessionalTag, type PlatformFeature,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const emptyProvider: Omit<MarketplaceProvider, "id" | "createdAt"> = {
  slug: "", name: "", categoryId: "", city: "", region: "", shortDescription: "", fullDescription: "",
  phone: "", whatsapp: "", coverImage: "", galleryImages: [], tags: [], serviceTypes: [],
  features: {}, isVerified: false, isFeatured: false, isRecommendedInCity: false, isPublished: true,
  instagramEmbed: "", youtubeEmbed: "", recommendedOrder: 0,
};

const regions = ["מרכז", "צפון", "דרום", "שרון", "ירושלים"];

const ProvidersAdmin = () => {
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [platformFeatures, setPlatformFeatures] = useState<PlatformFeature[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>(emptyProvider);
  const [isNew, setIsNew] = useState(false);

  const load = async () => {
    const [p, c, t, f] = await Promise.all([getProviders(), getCategories(), getTags(), getFeatures()]);
    setProviders(p);
    setCategories(c);
    setTags(t);
    setPlatformFeatures(f);
  };

  useEffect(() => { load(); }, []);

  const startNew = () => {
    setDraft({ ...emptyProvider, features: {}, galleryImages: [], tags: [], serviceTypes: [] });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (p: MarketplaceProvider) => {
    setDraft({ ...p });
    setIsNew(false);
    setEditing(p.id);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const toggleTag = (tagId: string) => {
    const currentTags = draft.tags || [];
    if (currentTags.includes(tagId)) {
      setDraft({ ...draft, tags: currentTags.filter((id: string) => id !== tagId) });
    } else {
      setDraft({ ...draft, tags: [...currentTags, tagId] });
    }
  };

  const toggleFeature = (featureId: string) => {
    const features = { ...draft.features };
    if (features[featureId]?.enabled) {
      features[featureId] = { featureId, enabled: false };
    } else {
      features[featureId] = { featureId, enabled: true };
    }
    setDraft({ ...draft, features });
  };

  const save = async () => {
    if (!draft.name || !draft.slug || !draft.categoryId) {
      toast.error("שם, slug וקטגוריה הם שדות חובה");
      return;
    }
    const serviceTypes = typeof draft.serviceTypes === "string"
      ? draft.serviceTypes.split("\n").filter(Boolean)
      : draft.serviceTypes;
    const galleryImages = typeof draft.galleryImages === "string"
      ? draft.galleryImages.split("\n").filter(Boolean)
      : draft.galleryImages;

    const data = { ...draft, serviceTypes, galleryImages };

    if (isNew) {
      await addProvider(data);
    } else {
      await updateProvider(editing!, data);
    }
    await load();
    cancel();
    toast.success("נותן שירות נשמר!");
  };

  const remove = async (id: string) => {
    await deleteProvider(id);
    await load();
    toast.success("נותן שירות נמחק");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-semibold text-lg text-foreground">נותני שירות ({providers.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />נותן שירות חדש</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-4 max-h-[70vh] overflow-y-auto">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "נותן שירות חדש" : "עריכת נותן שירות"}</h4>

          {/* Basic fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>שם העסק *</label><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug *</label><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div>
              <label className={labelCls}>קטגוריה *</label>
              <select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })} className={inputCls}>
                <option value="">בחרו קטגוריה</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>עיר</label><input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>אזור</label>
              <select value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} className={inputCls}>
                <option value="">בחרו אזור</option>
                {regions.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>טלפון</label><input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>WhatsApp</label><input value={draft.whatsapp || ""} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} className={inputCls} dir="ltr" /></div>
                        <div>
              <ImageUploadField
                label="????? ?????"
                value={draft.coverImage || ""}
                folder="providers/cover"
                onChange={(coverImage) => setDraft({ ...draft, coverImage })}
              />
            </div>
          </div>

          <div><label className={labelCls}>תיאור קצר</label><textarea value={draft.shortDescription} onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })} className={`${inputCls} min-h-[60px]`} /></div>
          <div><label className={labelCls}>תיאור מלא</label><textarea value={draft.fullDescription} onChange={(e) => setDraft({ ...draft, fullDescription: e.target.value })} className={`${inputCls} min-h-[100px]`} /></div>

          {/* Gallery */}
          <MultiImageUploadField
            label="?????? ?????"
            values={Array.isArray(draft.galleryImages) ? draft.galleryImages : []}
            folder="providers/gallery"
            onChange={(galleryImages) => setDraft({ ...draft, galleryImages })}
          />

          {/* Service types */}
          <div>
            <label className={labelCls}>סוגי שירות (שורה לכל שירות)</label>
            <textarea
              value={Array.isArray(draft.serviceTypes) ? draft.serviceTypes.join("\n") : draft.serviceTypes}
              onChange={(e) => setDraft({ ...draft, serviceTypes: e.target.value.split("\n") })}
              className={`${inputCls} min-h-[60px]`}
            />
          </div>

          {/* Tags multi-select */}
          <div>
            <label className={labelCls}>תגיות מקצועיות</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {tags.map((tag) => {
                const active = (draft.tags || []).includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feature toggles */}
          <div>
            <label className={labelCls}>תכונות ותוספים</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
              {platformFeatures.filter((f) => f.isActive).map((feature) => {
                const enabled = draft.features?.[feature.id]?.enabled || feature.includedInBase;
                return (
                  <label key={feature.id} className="flex min-w-0 items-center gap-2 bg-background rounded-lg p-2 border border-border cursor-pointer">
                    <Switch
                      checked={enabled}
                      onCheckedChange={() => toggleFeature(feature.id)}
                      disabled={feature.includedInBase}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground break-words">{feature.name}</p>
                      {feature.includedInBase && <p className="text-xs text-muted-foreground">כלול בבסיס</p>}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Video embeds */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Instagram Embed URL</label><input value={draft.instagramEmbed || ""} onChange={(e) => setDraft({ ...draft, instagramEmbed: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>YouTube Embed URL</label><input value={draft.youtubeEmbed || ""} onChange={(e) => setDraft({ ...draft, youtubeEmbed: e.target.value })} className={inputCls} dir="ltr" /></div>
          </div>

          {/* Status toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex min-w-0 items-center gap-2 bg-background rounded-lg p-3 border border-border cursor-pointer">
              <Switch checked={draft.isPublished} onCheckedChange={(v) => setDraft({ ...draft, isPublished: v })} />
              <span className="text-xs font-medium text-foreground">מפורסם</span>
            </label>
            <label className="flex min-w-0 items-center gap-2 bg-background rounded-lg p-3 border border-border cursor-pointer">
              <Switch checked={draft.isVerified} onCheckedChange={(v) => setDraft({ ...draft, isVerified: v })} />
              <span className="text-xs font-medium text-foreground">מאומת</span>
            </label>
            <label className="flex min-w-0 items-center gap-2 bg-background rounded-lg p-3 border border-border cursor-pointer">
              <Switch checked={draft.isFeatured} onCheckedChange={(v) => setDraft({ ...draft, isFeatured: v })} />
              <span className="text-xs font-medium text-foreground">מודגש</span>
            </label>
            <label className="flex min-w-0 items-center gap-2 bg-background rounded-lg p-3 border border-border cursor-pointer">
              <Switch checked={draft.isRecommendedInCity} onCheckedChange={(v) => setDraft({ ...draft, isRecommendedInCity: v })} />
              <span className="text-xs font-medium text-foreground">מומלץ בעיר</span>
            </label>
          </div>

          <div><label className={labelCls}>סדר מומלצים</label><input type="number" value={draft.recommendedOrder || 0} onChange={(e) => setDraft({ ...draft, recommendedOrder: Number(e.target.value) })} className={`${inputCls} w-24`} /></div>

          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      {/* Provider list */}
      <div className="space-y-2">
        {providers.map((p) => {
          const cat = categories.find((c) => c.id === p.categoryId);
          return (
            <div key={p.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-medium text-foreground text-sm truncate">{p.name}</p>
                  {p.isVerified && <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />}
                  {p.isFeatured && <Sparkles className="w-4 h-4 text-cta shrink-0" />}
                  {!p.isPublished && <EyeOff className="w-4 h-4 text-muted-foreground shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground">{cat?.name || p.categoryId} · {p.city} · {p.region}</p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => startEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(p.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProvidersAdmin;


