import { useEffect, useState } from "react";
import { Mail, Phone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  getContactSubmissions,
  type ContactSubmission,
  updateContactSubmissionStatus,
} from "@/lib/contactSubmissions";

const ContactSubmissionsAdmin = () => {
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setSubmissions(await getContactSubmissions());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: ContactSubmission["status"]) => {
    await updateContactSubmissionStatus(id, status);
    await load();
    toast.success("סטטוס הפנייה עודכן");
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">פניות קשר</h3>
        <p className="text-sm text-muted-foreground">מעקב אחר פניות שהגיעו מהטופס באתר וסיווג הטיפול בהן.</p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">טוען פניות...</div>
      ) : submissions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">עדיין אין פניות חדשות.</div>
      ) : (
        <div className="space-y-3">
          {submissions.map((submission) => (
            <div key={submission.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-base font-semibold text-foreground">{submission.fullName}</h4>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{submission.contactType}</span>
                    <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] text-foreground">{submission.status}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{submission.email}</span>
                    <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{submission.phone}</span>
                    {submission.businessName && <span>{submission.businessName}</span>}
                    {submission.area && <span>{submission.area}</span>}
                  </div>
                  <p className="text-sm text-foreground">{submission.message}</p>
                  <div className="grid grid-cols-1 gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                    {submission.providerType && <span>סוג נותן שירות: {submission.providerType}</span>}
                    {submission.advertiserBudget && <span>תקציב מפרסם: {submission.advertiserBudget}</span>}
                    {submission.dogName && <span>שם הכלב: {submission.dogName}</span>}
                    {submission.dogNeeds && <span>צרכי הכלב: {submission.dogNeeds}</span>}
                    <span>נשלח: {new Date(submission.createdAt).toLocaleString("he-IL")}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 lg:w-[260px] lg:justify-end">
                  <Button variant="soft" size="sm" onClick={() => updateStatus(submission.id, "new")}>חדש</Button>
                  <Button variant="soft" size="sm" onClick={() => updateStatus(submission.id, "in_progress")}>בטיפול</Button>
                  <Button variant="primary" size="sm" onClick={() => updateStatus(submission.id, "closed")}>סגור</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContactSubmissionsAdmin;
