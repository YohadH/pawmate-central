import { useEffect, useState } from "react";
import { BadgeCheck, EyeOff, Pencil, Plus, Save, Sparkles, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";

import { ImageUploadField, MultiImageUploadField } from "@/components/admin/ImageUploadField";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  addProvider,
  deleteProvider,
  getCategories,
  getFeatures,
  getProviders,
  getTags,
  updateProvider,
  type MarketplaceProvider,
  type PlatformFeature,
  type ProfessionalTag,
  type ServiceCategory,
} from "@/lib/marketplaceData";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const emptyProvider: Omit<MarketplaceProvider, "id" | "createdAt"> = {
  slug: "",
  name: "",
  businessLogo: "",
  profileImage: "",
  contactName: "",
  firstName: "",
  lastName: "",
  slogan: "",
  categoryId: "",
  city: "",
  region: "",
  shortDescription: "",
  fullDescription: "",
  phone: "",
  whatsapp: "",
  firstMeetingPrice: "",
  priceRangeLabel: "",
  pricingOptions: [],
  coverImage: "",
  galleryImages: [],
  tags: [],
  clientTags: [],
  serviceTypes: [],
  features: {},
  embeddedVideos: [],
  featureAccess: {},
  planKey: "pilot-free",
  pilotFreeUntil: "",
  hideAvailability: true,
  isVerified: false,
  isFeatured: false,
  isRecommendedInCity: false,
  isPublished: true,
  instagramEmbed: "",
  youtubeEmbed: "",
  recommendedOrder: 0,
  accepts_dog_sizes: [],
  accepts_energy_levels: [],
  accepts_reactivity_levels: [],
  accepts_aggression: false,
  accepts_puppies: false,
  accepts_unneutered: false,
  accepts_anxious_dogs: false,
  avoids_dog_types: [],
};

const regions = ["מרכז", "צפון", "דרום", "ירושלים", "השרון"];

// Dog-matching enum options (Hebrew labels for admin UI)
const dogSizeOptions: { value: "small" | "medium" | "large" | "giant"; label: string }[] = [
  { value: "small", label: "קטן" },
  { value: "medium", label: "בינוני" },
  { value: "large", label: "גדול" },
  { value: "giant", label: "ענק" },
];
const energyLevelOptions: { value: "low" | "medium" | "high" | "very_high"; label: string }[] = [
  { value: "low", label: "נמוכה" },
  { value: "medium", label: "בינונית" },
  { value: "high", label: "גבוהה" },
  { value: "very_high", label: "גבוהה מאוד" },
];
const reactivityLevelOptions: { value: "calm" | "mild" | "moderate" | "high"; label: string }[] = [
  { value: "calm", label: "רגוע" },
  { value: "mild", label: "קל" },
  { value: "moderate", label: "בינוני" },
  { value: "high", label: "גבוה" },
];
const planOptions = [
  { key: "pilot-free", label: "Pilot Free" },
  { key: "starter", label: "Starter" },
  { key: "pro", label: "Pro" },
];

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

  useEffect(() => {
    void load();
  }, []);

  const startNew = () => {
    setDraft({ ...emptyProvider });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (provider: MarketplaceProvider) => {
    setDraft({
      ...emptyProvider,
      ...provider,
      pricingOptions: provider.pricingOptions || [],
      embeddedVideos: provider.embeddedVideos || [],
      clientTags: provider.clientTags || [],
    });
    setIsNew(false);
    setEditing(provider.id);
  };

  const cancel = () => {
    setEditing(null);
    setIsNew(false);
  };

  const toggleTag = (tagId: string, field: "tags" | "clientTags") => {
    const current = draft[field] || [];
    setDraft({
      ...draft,
      [field]: current.includes(tagId)
        ? current.filter((id: string) => id !== tagId)
        : [...current, tagId],
    });
  };

  const toggleFeature = (featureId: string) => {
    const features = { ...draft.features };
    features[featureId] = { featureId, enabled: !features[featureId]?.enabled };
    setDraft({ ...draft, features });
  };

  const toggleAcceptValue = <T extends string>(field: "accepts_dog_sizes" | "accepts_energy_levels" | "accepts_reactivity_levels", value: T) => {
    const current: T[] = (draft[field] as T[]) || [];
    setDraft({
      ...draft,
      [field]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
    });
  };

  const save = async () => {
    if (!draft.name || !draft.slug || !draft.categoryId) {
      toast.error("שם, slug וקטגוריה הם שדות חובה");
      return;
    }

    const data = {
      ...draft,
      serviceTypes: typeof draft.serviceTypes === "string" ? draft.serviceTypes.split("\n").filter(Boolean) : draft.serviceTypes,
      galleryImages: typeof draft.galleryImages === "string" ? draft.galleryImages.split("\n").filter(Boolean) : draft.galleryImages,
      pricingOptions: (draft.pricingOptions || []).filter((option: { label?: string; price?: string }) => option.label || option.price),
      embeddedVideos: (draft.embeddedVideos || []).filter((video: { url?: string }) => video.url),
    };

    if (isNew) {
      await addProvider(data);
    } else {
      await updateProvider(editing!, data);
    }

    await load();
    cancel();
    toast.success("נותן השירות נשמר");
  };

  const remove = async (id: string) => {
    await deleteProvider(id);
    await load();
    toast.success("נותן השירות נמחק");
  };

  const updatePricingOption = (index: number, field: "label" | "price" | "details", value: string) => {
    const next = [...(draft.pricingOptions || [])];
    next[index] = { ...(next[index] || { label: "", price: "", details: "" }), [field]: value };
    setDraft({ ...draft, pricingOptions: next });
  };

  const updateEmbeddedVideo = (index: number, field: "url" | "title" | "platform", value: string) => {
    const next = [...(draft.embeddedVideos || [])];
    next[index] = { ...(next[index] || { url: "", title: "", platform: "iframe" }), [field]: value };
    setDraft({ ...draft, embeddedVideos: next });
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-foreground">נותני שירות ({providers.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />נותן שירות חדש</Button>
      </div>

      {editing && (
        <div className="mb-4 max-h-[75vh] space-y-5 overflow-y-auto rounded-xl border-2 border-accent bg-card p-5">
          <h4 className="font-display text-lg font-semibold text-foreground">{isNew ? "נותן שירות חדש" : "עריכת נותן שירות"}</h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className={labelCls}>שם העסק *</label><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug *</label><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>שם פרטי</label><input value={draft.firstName || ""} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>שם משפחה</label><input value={draft.lastName || ""} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>שם איש קשר</label><input value={draft.contactName || ""} onChange={(e) => setDraft({ ...draft, contactName: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>סלוגן עסקי</label><input value={draft.slogan || ""} onChange={(e) => setDraft({ ...draft, slogan: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>קטגוריה *</label>
              <select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })} className={inputCls}>
                <option value="">בחרו קטגוריה</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>עיר</label><input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>אזור</label>
              <select value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} className={inputCls}>
                <option value="">בחרו אזור</option>
                {regions.map((region) => <option key={region} value={region}>{region}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>טלפון</label><input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>WhatsApp</label><input value={draft.whatsapp || ""} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>מחיר פגישת היכרות</label><input value={draft.firstMeetingPrice || ""} onChange={(e) => setDraft({ ...draft, firstMeetingPrice: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>תווית טווח מחירים</label><input value={draft.priceRangeLabel || ""} onChange={(e) => setDraft({ ...draft, priceRangeLabel: e.target.value })} className={inputCls} placeholder='למשל: החל מ־250 ₪' /></div>
            <div>
              <label className={labelCls}>תוכנית</label>
              <select value={draft.planKey || "pilot-free"} onChange={(e) => setDraft({ ...draft, planKey: e.target.value })} className={inputCls}>
                {planOptions.map((plan) => <option key={plan.key} value={plan.key}>{plan.label}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>פיילוט חינם עד</label><input type="date" value={draft.pilotFreeUntil || ""} onChange={(e) => setDraft({ ...draft, pilotFreeUntil: e.target.value })} className={inputCls} /></div>
          </div>

          <div><label className={labelCls}>תיאור קצר</label><textarea value={draft.shortDescription} onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })} className={`${inputCls} min-h-[80px]`} /></div>
          <div><label className={labelCls}>אודות / תיאור מלא</label><textarea value={draft.fullDescription} onChange={(e) => setDraft({ ...draft, fullDescription: e.target.value })} className={`${inputCls} min-h-[130px]`} /></div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <ImageUploadField label="לוגו העסק" value={draft.businessLogo || ""} folder="providers/logo" onChange={(businessLogo) => setDraft({ ...draft, businessLogo })} />
            <ImageUploadField label="תמונת פרופיל" value={draft.profileImage || ""} folder="providers/profile" onChange={(profileImage) => setDraft({ ...draft, profileImage })} />
            <ImageUploadField label="תמונת שער" value={draft.coverImage || ""} folder="providers/cover" onChange={(coverImage) => setDraft({ ...draft, coverImage })} />
          </div>

          <MultiImageUploadField label="גלריית תמונות" values={Array.isArray(draft.galleryImages) ? draft.galleryImages : []} folder="providers/gallery" onChange={(galleryImages) => setDraft({ ...draft, galleryImages })} />

          <div>
            <label className={labelCls}>שירותים נוספים (שורה לכל שירות)</label>
            <textarea value={Array.isArray(draft.serviceTypes) ? draft.serviceTypes.join("\n") : draft.serviceTypes} onChange={(e) => setDraft({ ...draft, serviceTypes: e.target.value.split("\n") })} className={`${inputCls} min-h-[80px]`} />
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <h5 className="font-display font-medium text-foreground">שורות תמחור</h5>
              <Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, pricingOptions: [...(draft.pricingOptions || []), { label: "", price: "", details: "" }] })}>הוספת שורה</Button>
            </div>
            <div className="space-y-3">
              {(draft.pricingOptions || []).map((option: any, index: number) => (
                <div key={index} className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_180px_1fr_auto]">
                  <input value={option.label || ""} onChange={(e) => updatePricingOption(index, "label", e.target.value)} className={inputCls} placeholder="כותרת" />
                  <input value={option.price || ""} onChange={(e) => updatePricingOption(index, "price", e.target.value)} className={inputCls} placeholder="מחיר" />
                  <input value={option.details || ""} onChange={(e) => updatePricingOption(index, "details", e.target.value)} className={inputCls} placeholder="פרטים נוספים" />
                  <Button variant="ghost" size="sm" onClick={() => setDraft({ ...draft, pricingOptions: (draft.pricingOptions || []).filter((_: unknown, currentIndex: number) => currentIndex !== index) })}><Trash2 className="w-4 h-4" /></Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <h5 className="font-display font-medium text-foreground">וידאו והטמעות</h5>
              <Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, embeddedVideos: [...(draft.embeddedVideos || []), { url: "", title: "", platform: "iframe" }] })}>הוספת וידאו</Button>
            </div>
            <div className="space-y-3">
              {(draft.embeddedVideos || []).map((video: any, index: number) => (
                <div key={index} className="grid grid-cols-1 gap-2 md:grid-cols-[1.4fr_1fr_150px_auto]">
                  <input value={video.url || ""} onChange={(e) => updateEmbeddedVideo(index, "url", e.target.value)} className={inputCls} placeholder="Embed URL" dir="ltr" />
                  <input value={video.title || ""} onChange={(e) => updateEmbeddedVideo(index, "title", e.target.value)} className={inputCls} placeholder="כותרת" />
                  <select value={video.platform || "iframe"} onChange={(e) => updateEmbeddedVideo(index, "platform", e.target.value)} className={inputCls}>
                    <option value="iframe">iframe</option>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                  </select>
                  <Button variant="ghost" size="sm" onClick={() => setDraft({ ...draft, embeddedVideos: (draft.embeddedVideos || []).filter((_: unknown, currentIndex: number) => currentIndex !== index) })}><Trash2 className="w-4 h-4" /></Button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>תגיות כלליות לבית העסק</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {tags.map((tag) => {
                const active = (draft.tags || []).includes(tag.id);
                return (
                  <button key={tag.id} type="button" onClick={() => toggleTag(tag.id, "tags")} className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={labelCls}>תגיות רלוונטיות ללקוח</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {tags.map((tag) => {
                const active = (draft.clientTags || []).includes(tag.id);
                return (
                  <button key={`${tag.id}-client`} type="button" onClick={() => toggleTag(tag.id, "clientTags")} className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={labelCls}>פיצ'רים פתוחים</label>
            <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {platformFeatures.filter((feature) => feature.isActive).map((feature) => {
                const enabled = draft.features?.[feature.id]?.enabled || feature.includedInBase;
                return (
                  <label key={feature.id} className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background p-2">
                    <Switch checked={enabled} onCheckedChange={() => toggleFeature(feature.id)} disabled={feature.includedInBase} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs font-medium text-foreground">{feature.name}</p>
                      {feature.includedInBase && <p className="text-xs text-muted-foreground">כלול בבסיס</p>}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.isPublished} onCheckedChange={(value) => setDraft({ ...draft, isPublished: value })} /><span className="text-xs font-medium text-foreground">מפורסם</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.isVerified} onCheckedChange={(value) => setDraft({ ...draft, isVerified: value })} /><span className="text-xs font-medium text-foreground">מאומת</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.isFeatured} onCheckedChange={(value) => setDraft({ ...draft, isFeatured: value })} /><span className="text-xs font-medium text-foreground">מומלץ</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.isRecommendedInCity} onCheckedChange={(value) => setDraft({ ...draft, isRecommendedInCity: value })} /><span className="text-xs font-medium text-foreground">מומלץ בעיר</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.hideAvailability ?? true} onCheckedChange={(value) => setDraft({ ...draft, hideAvailability: value })} /><span className="text-xs font-medium text-foreground">הסתר זמינות</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.featureAccess?.showPublicContactName !== false} onCheckedChange={(value) => setDraft({ ...draft, featureAccess: { ...(draft.featureAccess || {}), showPublicContactName: value } })} /><span className="text-xs font-medium text-foreground">הצג שם איש קשר</span></label>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={draft.featureAccess?.showPublicProfileImage !== false} onCheckedChange={(value) => setDraft({ ...draft, featureAccess: { ...(draft.featureAccess || {}), showPublicProfileImage: value } })} /><span className="text-xs font-medium text-foreground">הצג תמונת בעל העסק</span></label>
          </div>

          <div className="rounded-xl border border-border bg-background p-4 space-y-4">
            <h5 className="font-display font-medium text-foreground">התאמה לכלבים</h5>

            <div>
              <label className={labelCls}>מקבל גדלים</label>
              <div className="flex flex-wrap gap-2">
                {dogSizeOptions.map((option) => {
                  const active = (draft.accepts_dog_sizes || []).includes(option.value);
                  return (
                    <button key={option.value} type="button" onClick={() => toggleAcceptValue("accepts_dog_sizes", option.value)} className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={labelCls}>מקבל רמות אנרגיה</label>
              <div className="flex flex-wrap gap-2">
                {energyLevelOptions.map((option) => {
                  const active = (draft.accepts_energy_levels || []).includes(option.value);
                  return (
                    <button key={option.value} type="button" onClick={() => toggleAcceptValue("accepts_energy_levels", option.value)} className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={labelCls}>מקבל רמות ריאקטיביות</label>
              <div className="flex flex-wrap gap-2">
                {reactivityLevelOptions.map((option) => {
                  const active = (draft.accepts_reactivity_levels || []).includes(option.value);
                  return (
                    <button key={option.value} type="button" onClick={() => toggleAcceptValue("accepts_reactivity_levels", option.value)} className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={!!draft.accepts_aggression} onCheckedChange={(value) => setDraft({ ...draft, accepts_aggression: value })} /><span className="text-xs font-medium text-foreground">מקבל כלבים תוקפניים</span></label>
              <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={!!draft.accepts_puppies} onCheckedChange={(value) => setDraft({ ...draft, accepts_puppies: value })} /><span className="text-xs font-medium text-foreground">מקבל גורים</span></label>
              <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={!!draft.accepts_unneutered} onCheckedChange={(value) => setDraft({ ...draft, accepts_unneutered: value })} /><span className="text-xs font-medium text-foreground">מקבל לא מסורסים/מעוקרים</span></label>
              <label className="flex items-center gap-2 rounded-lg border border-border bg-background p-3"><Switch checked={!!draft.accepts_anxious_dogs} onCheckedChange={(value) => setDraft({ ...draft, accepts_anxious_dogs: value })} /><span className="text-xs font-medium text-foreground">מקבל כלבים חרדתיים</span></label>
            </div>

            <div>
              <label className={labelCls}>סוגי כלבים שאינו מקבל (שורה לכל סוג)</label>
              <textarea
                value={Array.isArray(draft.avoids_dog_types) ? draft.avoids_dog_types.join("\n") : (draft.avoids_dog_types || "")}
                onChange={(e) => setDraft({ ...draft, avoids_dog_types: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                className={`${inputCls} min-h-[60px]`}
                placeholder="לדוגמה: לא מתאים לכלבים גדולים מאוד"
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>סדר המלצה</label>
            <input type="number" value={draft.recommendedOrder || 0} onChange={(e) => setDraft({ ...draft, recommendedOrder: Number(e.target.value) })} className={`${inputCls} w-28`} />
          </div>

          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {providers.map((provider) => {
          const category = categories.find((current) => current.id === provider.categoryId);
          return (
            <div key={provider.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-accent/20">
                <Users className="h-5 w-5 text-leaf-text" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-display text-sm font-medium text-foreground">{provider.name}</p>
                  {provider.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-blue-500" />}
                  {provider.isFeatured && <Sparkles className="h-4 w-4 shrink-0 text-cta" />}
                  {!provider.isPublished && <EyeOff className="h-4 w-4 shrink-0 text-muted-foreground" />}
                </div>
                <p className="text-xs text-muted-foreground">{category?.name || provider.categoryId} · {provider.city} · {provider.region}</p>
              </div>
              <div className="flex flex-shrink-0 gap-1">
                <Button variant="ghost" size="sm" onClick={() => startEdit(provider)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(provider.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProvidersAdmin;
