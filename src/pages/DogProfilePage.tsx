import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Dog, Save, Plus, Trash2, PawPrint } from "lucide-react";
import {
  getDogProfiles, addDogProfile, updateDogProfile, deleteDogProfile,
  getBehaviorTags,
  type DogProfile, type BehaviorTag,
} from "@/lib/marketplaceData";
import { useCMS } from "@/contexts/CMSContext";
import EditableText from "@/components/EditableText";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";

const sizeLabels: Record<string, string> = {
  small: "קטן (עד 10 ק״ג)",
  medium: "בינוני (10-25 ק״ג)",
  large: "גדול (25-45 ק״ג)",
  giant: "ענק (45+ ק״ג)",
};

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const labelCls = "block text-sm font-display font-medium text-foreground mb-1";

const DogProfilePage = () => {
  const { getContent } = useCMS();
  const [profiles, setProfiles] = useState<DogProfile[]>([]);
  const [behaviorTags, setBehaviorTags] = useState<BehaviorTag[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [draft, setDraft] = useState<Partial<DogProfile>>({});

  useEffect(() => {
    Promise.all([getDogProfiles(), getBehaviorTags()]).then(([p, b]) => {
      setProfiles(p);
      setBehaviorTags(b);
    });
  }, []);

  const startNew = () => {
    setDraft({ dogName: "", breed: "", age: "", size: "medium", behaviorIssues: [], city: "", region: "", ownerName: "" });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (p: DogProfile) => {
    setDraft({ ...p });
    setIsNew(false);
    setEditing(p.id);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const toggleBehavior = (tagId: string) => {
    const current = draft.behaviorIssues || [];
    if (current.includes(tagId)) {
      setDraft({ ...draft, behaviorIssues: current.filter((id) => id !== tagId) });
    } else {
      setDraft({ ...draft, behaviorIssues: [...current, tagId] });
    }
  };

  const save = async () => {
    if (!draft.dogName) { toast.error("שם הכלב הוא שדה חובה"); return; }
    if (isNew) {
      await addDogProfile(draft as Omit<DogProfile, "id" | "createdAt">);
    } else {
      await updateDogProfile(editing!, draft);
    }
    setProfiles(await getDogProfiles());
    cancel();
    toast.success("פרופיל הכלב נשמר! 🐾");
  };

  const remove = async (id: string) => {
    await deleteDogProfile(id);
    setProfiles(await getDogProfiles());
    toast.success("פרופיל נמחק");
  };

  return (
    <Layout>
      <PageZoneRenderer pageId="dog_profile" zone="before" />
      <section className="section-padding">
        <div className="container-main max-w-3xl">
          <ScrollReveal>
            <div className="text-center mb-10">
              <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Dog className="w-10 h-10 text-accent" />
              </div>
              <EditableText contentKey="dog_page_title" fallback="פרופיל הכלב שלי 🐕" as="h1" className="font-display font-bold text-3xl text-foreground mb-2" />
              <EditableText contentKey="dog_page_subtitle" fallback="צרו פרופיל לכלב שלכם כדי לקבל המלצות מותאמות אישית" as="p" className="text-muted-foreground" />
            </div>
          </ScrollReveal>

          {/* Existing profiles */}
          {profiles.length > 0 && !editing && (
            <ScrollReveal>
              <div className="space-y-4 mb-8">
                {profiles.map((profile) => (
                  <div key={profile.id} className="bg-card rounded-xl border border-border p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <PawPrint className="w-5 h-5 text-accent" />
                          <h3 className="font-display font-semibold text-foreground text-lg">{profile.dogName}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {profile.breed && `${profile.breed} · `}
                          {profile.age && `גיל ${profile.age} · `}
                          {sizeLabels[profile.size] || profile.size}
                        </p>
                        {profile.behaviorIssues.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {profile.behaviorIssues.map((id) => {
                              const tag = behaviorTags.find((t) => t.id === id);
                              return tag ? (
                                <span key={id} className="bg-secondary/30 text-foreground text-xs px-2 py-0.5 rounded-full">
                                  {tag.name}
                                </span>
                              ) : null;
                            })}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => startEdit(profile)}>✏️</Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(profile.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          )}

          {/* Edit / New form */}
          {editing ? (
            <ScrollReveal>
              <div className="bg-card rounded-xl border-2 border-accent p-6 space-y-4">
                <h2 className="font-display font-semibold text-xl text-foreground">
                  {isNew ? <EditableText contentKey="dog_new_title" fallback="🐾 כלב חדש" as="span" /> : <EditableText contentKey="dog_edit_title" fallback="✏️ עריכת פרופיל" as="span" />}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <EditableText contentKey="dog_name_label" fallback="שם הכלב *" as="label" className={labelCls} />
                    <input value={draft.dogName || ""} onChange={(e) => setDraft({ ...draft, dogName: e.target.value })} className={inputCls} placeholder="למשל: סאמר" />
                  </div>
                  <div>
                    <EditableText contentKey="dog_breed_label" fallback="גזע" as="label" className={labelCls} />
                    <input value={draft.breed || ""} onChange={(e) => setDraft({ ...draft, breed: e.target.value })} className={inputCls} placeholder="למשל: גולדן רטריבר" />
                  </div>
                  <div>
                    <EditableText contentKey="dog_age_label" fallback="גיל" as="label" className={labelCls} />
                    <input value={draft.age || ""} onChange={(e) => setDraft({ ...draft, age: e.target.value })} className={inputCls} placeholder="למשל: 3 שנים" />
                  </div>
                  <div>
                    <EditableText contentKey="dog_size_label" fallback="גודל" as="label" className={labelCls} />
                    <select value={draft.size || "medium"} onChange={(e) => setDraft({ ...draft, size: e.target.value as DogProfile["size"] })} className={inputCls}>
                      {Object.entries(sizeLabels).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <EditableText contentKey="dog_city_label" fallback="עיר" as="label" className={labelCls} />
                    <input value={draft.city || ""} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={inputCls} placeholder="למשל: תל אביב" />
                  </div>
                  <div>
                    <EditableText contentKey="dog_owner_label" fallback="שם הבעלים" as="label" className={labelCls} />
                    <input value={draft.ownerName || ""} onChange={(e) => setDraft({ ...draft, ownerName: e.target.value })} className={inputCls} />
                  </div>
                </div>

                {/* Behavior issues */}
                <div>
                  <EditableText contentKey="dog_behavior_label" fallback="בעיות התנהגות (בחרו את הרלוונטיות)" as="label" className={labelCls} />
                  <div className="flex flex-wrap gap-2 mt-1">
                    {behaviorTags.map((tag) => {
                      const active = (draft.behaviorIssues || []).includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleBehavior(tag.id)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                            active
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted text-muted-foreground hover:bg-secondary/40"
                          }`}
                        >
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="cta" onClick={save} className="gap-1.5">
                    <Save className="w-4 h-4" />
                    <EditableText contentKey="dog_save_btn" fallback="שמירה" as="span" />
                  </Button>
                  <Button variant="outline" onClick={cancel}>
                    <EditableText contentKey="dog_cancel_btn" fallback="ביטול" as="span" />
                  </Button>
                </div>
              </div>
            </ScrollReveal>
          ) : (
            <ScrollReveal>
              <div className="text-center">
                <Button variant="cta" onClick={startNew} className="gap-2">
                  <Plus className="w-5 h-5" />
                  <EditableText contentKey="dog_add_btn" fallback="הוסיפו כלב חדש" as="span" />
                </Button>
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>
      <PageZoneRenderer pageId="dog_profile" zone="after" />
    </Layout>
  );
};

export default DogProfilePage;
