import { useState, type FormEvent } from "react";
import { HelpCircle, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { submitProviderClaim, type MarketplaceProvider } from "@/lib/marketplaceData";
import { logger } from "@/lib/logger";

interface ClaimBusinessDialogProps {
  provider: Pick<MarketplaceProvider, "id" | "slug" | "name">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// PAW-CLAIM-MODEL: "this is my business — claim it" request form. Captures a
// pending claim request only; it never advances the provider's claim_status
// (that transition is admin/server-only, gated by RLS). Verification / approval
// happens out-of-band.
const ClaimBusinessDialog = ({ provider, open, onOpenChange }: ClaimBusinessDialogProps) => {
  const [claimantName, setClaimantName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [verificationMethod, setVerificationMethod] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const resetForm = () => {
    setClaimantName("");
    setContactEmail("");
    setContactPhone("");
    setVerificationMethod("");
    setMessage("");
    setSubmitted(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && !submitting) {
      resetForm();
    }
    onOpenChange(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (!claimantName.trim() || !verificationMethod.trim()) {
      toast.error("נא למלא שם ואיך אפשר לאמת שהעסק שלך.");
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {
      toast.error("נא להשאיר אימייל או טלפון כדי שנוכל לחזור אליך.");
      return;
    }

    setSubmitting(true);
    try {
      await submitProviderClaim({
        providerId: provider.id,
        providerSlug: provider.slug,
        claimantName: claimantName.trim(),
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        verificationMethod: verificationMethod.trim(),
        message: message.trim() || undefined,
      });
      setSubmitted(true);
      toast.success("קיבלנו את בקשת הבעלות. נחזור אליך לאימות בהקדם.");
    } catch (error) {
      logger.error("ClaimBusinessDialog.submit", "Failed to submit provider claim", error);
      toast.error("משהו השתבש. נסו שוב עוד רגע.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center gap-2 font-display">
            <HelpCircle className="h-5 w-5 text-amber-600" />
            זה העסק שלי — לתבוע בעלות
          </DialogTitle>
          <DialogDescription>
            {`הרישום של "${provider.name}" נוצר מנתונים ציבוריים וטרם אומת על ידי בעל העסק. `}
            השאירו פרטים ואיך נוכל לאמת שהעסק שלכם — נחזור אליכם לאימות ולהעברת הרישום לבעלותכם.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-2 text-center">
            <p className="text-sm text-muted-foreground">
              תודה! בקשת הבעלות התקבלה ותיבדק על ידי הצוות. נחזור אליכם לאימות.
            </p>
            <Button type="button" variant="cta" className="w-full" onClick={() => handleOpenChange(false)}>
              סגירה
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="claim-name">שם מלא *</Label>
              <Input
                id="claim-name"
                value={claimantName}
                onChange={(e) => setClaimantName(e.target.value)}
                placeholder="השם שלך"
                autoComplete="name"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="claim-email">אימייל</Label>
                <Input
                  id="claim-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="claim-phone">טלפון</Label>
                <Input
                  id="claim-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="050-0000000"
                  autoComplete="tel"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="claim-verify">איך נוכל לאמת שזה העסק שלך? *</Label>
              <Input
                id="claim-verify"
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
                placeholder="למשל: הטלפון/האימייל תואמים, מסמכי עסק, עמוד רשמי"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="claim-message">הודעה (רשות)</Label>
              <Textarea
                id="claim-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="כל דבר שיעזור לנו לאמת ולעדכן את הרישום"
                rows={3}
              />
            </div>

            <Button type="submit" variant="cta" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  שולח…
                </>
              ) : (
                "שליחת בקשת בעלות"
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ClaimBusinessDialog;
