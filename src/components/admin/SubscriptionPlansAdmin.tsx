import { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  deleteSubscriptionPlan,
  getSubscriptionPlans,
  saveSubscriptionPlan,
  type SubscriptionPlan,
} from "@/lib/subscriptionPlans";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const emptyPlan: SubscriptionPlan = {
  key: "",
  name: "",
  description: "",
  monthlyPrice: 0,
  yearlyPrice: 0,
  isActive: true,
  displayOrder: 0,
  featureRules: {
    galleryLimit: 5,
    videoLimit: 1,
    pricingRowsLimit: 2,
    allFeaturesUnlocked: false,
  },
};

const SubscriptionPlansAdmin = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<SubscriptionPlan>(emptyPlan);

  const load = async () => {
    const data = await getSubscriptionPlans();
    setPlans(data);
  };

  useEffect(() => {
    void load();
  }, []);

  const startNew = () => {
    setDraft({ ...emptyPlan, key: "", name: "", displayOrder: plans.length });
    setEditingKey("__new__");
  };

  const startEdit = (plan: SubscriptionPlan) => {
    setDraft({
      ...plan,
      featureRules: {
        galleryLimit: 5,
        videoLimit: 1,
        pricingRowsLimit: 2,
        allFeaturesUnlocked: false,
        ...(plan.featureRules || {}),
      },
    });
    setEditingKey(plan.key);
  };

  const cancel = () => {
    setEditingKey(null);
    setDraft(emptyPlan);
  };

  const save = async () => {
    if (!draft.key.trim() || !draft.name.trim()) {
      toast.error("מפתח ושם תוכנית הם שדות חובה");
      return;
    }

    await saveSubscriptionPlan({
      ...draft,
      key: draft.key.trim(),
      name: draft.name.trim(),
      description: draft.description.trim(),
    });
    await load();
    cancel();
    toast.success("התוכנית נשמרה");
  };

  const remove = async (key: string) => {
    await deleteSubscriptionPlan(key);
    await load();
    toast.success("התוכנית נמחקה");
  };

  const setRule = (key: string, value: string | number | boolean) => {
    setDraft((current) => ({
      ...current,
      featureRules: {
        ...current.featureRules,
        [key]: value,
      },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-foreground">תוכניות מנוי</h3>
          <p className="text-sm text-muted-foreground">ניהול פיילוט, חבילות עתידיות ומגבלות פיצ'רים לפי תוכנית.</p>
        </div>
        <Button variant="primary" size="sm" onClick={startNew}>
          <Plus className="w-4 h-4" />
          תוכנית חדשה
        </Button>
      </div>

      {editingKey && (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <h4 className="font-display text-lg font-semibold text-foreground">
            {editingKey === "__new__" ? "תוכנית חדשה" : `עריכת ${draft.name}`}
          </h4>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className={labelCls}>מפתח</label>
              <input
                value={draft.key}
                onChange={(event) => setDraft((current) => ({ ...current, key: event.target.value }))}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>שם</label>
              <input
                value={draft.name}
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>מחיר חודשי</label>
              <input
                type="number"
                value={draft.monthlyPrice ?? 0}
                onChange={(event) => setDraft((current) => ({ ...current, monthlyPrice: Number(event.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>מחיר שנתי</label>
              <input
                type="number"
                value={draft.yearlyPrice ?? 0}
                onChange={(event) => setDraft((current) => ({ ...current, yearlyPrice: Number(event.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>סדר תצוגה</label>
              <input
                type="number"
                value={draft.displayOrder}
                onChange={(event) => setDraft((current) => ({ ...current, displayOrder: Number(event.target.value) }))}
                className={inputCls}
              />
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(event) => setDraft((current) => ({ ...current, isActive: event.target.checked }))}
                className="h-4 w-4"
              />
              תוכנית פעילה
            </label>
          </div>

          <div>
            <label className={labelCls}>תיאור</label>
            <textarea
              value={draft.description}
              onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
              className={`${inputCls} min-h-[96px]`}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={labelCls}>מקסימום תמונות בגלריה</label>
              <input
                type="number"
                value={Number(draft.featureRules.galleryLimit || 0)}
                onChange={(event) => setRule("galleryLimit", Number(event.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>מקסימום סרטונים</label>
              <input
                type="number"
                value={Number(draft.featureRules.videoLimit || 0)}
                onChange={(event) => setRule("videoLimit", Number(event.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>מקסימום שורות תמחור</label>
              <input
                type="number"
                value={Number(draft.featureRules.pricingRowsLimit || 0)}
                onChange={(event) => setRule("pricingRowsLimit", Number(event.target.value))}
                className={inputCls}
              />
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={Boolean(draft.featureRules.allFeaturesUnlocked)}
                onChange={(event) => setRule("allFeaturesUnlocked", event.target.checked)}
                className="h-4 w-4"
              />
              כל הפיצ'רים פתוחים
            </label>
          </div>

          <div className="flex gap-2">
            <Button variant="primary" onClick={save}>
              <Save className="w-4 h-4" />
              שמירה
            </Button>
            <Button variant="soft" onClick={cancel}>
              <X className="w-4 h-4" />
              ביטול
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {plans.map((plan) => (
          <div key={plan.key} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-display text-sm font-semibold text-foreground">{plan.name}</p>
                {!plan.isActive && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">לא פעיל</span>}
              </div>
              <p className="text-xs text-muted-foreground">{plan.key}</p>
              <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => startEdit(plan)}>
                <Pencil className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => remove(plan.key)}>
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SubscriptionPlansAdmin;
