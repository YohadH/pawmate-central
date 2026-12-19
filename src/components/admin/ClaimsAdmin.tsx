import { useEffect, useState } from "react";
import { BadgeCheck, Building2, Check, Mail, Phone, UserRoundPlus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  getProviderClaims,
  getProviders,
  updateProvider,
  updateProviderClaimStatus,
  type MarketplaceProvider,
  type ProviderClaim,
} from "@/lib/marketplaceData";

/**
 * PAW-CLAIM-APPROVAL admin tab.
 *
 * Two independent PENDING-claim queues, both of which previously dead-ended at
 * manual Supabase-dashboard edits:
 *
 *   1. Self-onboarded providers — a business filled the "הצטרפו כנותני שירות"
 *      (JoinAsProviderPage) form. addProvider() creates the row with
 *      isPublished=false, so it is invisible on the public marketplace until an
 *      admin approves it. Approve => publish (isPublished=true). Reject => keep
 *      hidden (admin may later delete it from the "נותני שירות" tab).
 *
 *   2. Seeded-listing claims — someone submitted "this is my business — claim it"
 *      against a seeded (Google-Places-sourced) provider, captured as a row in
 *      marketplace_provider_claims (status='pending'). Approve => claim row
 *      'approved' + the target provider's claim_status flips 'unclaimed'→'claimed'.
 *      Reject => claim row 'rejected'; the provider stays 'unclaimed' (still a
 *      claimable lead).
 */
const ClaimsAdmin = () => {
  const [pendingProviders, setPendingProviders] = useState<MarketplaceProvider[]>([]);
  const [pendingClaims, setPendingClaims] = useState<ProviderClaim[]>([]);
  const [allProviders, setAllProviders] = useState<MarketplaceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [providers, claims] = await Promise.all([getProviders(), getProviderClaims()]);
      setAllProviders(providers);
      // Source 1: self-onboarded providers awaiting approval = not yet published.
      setPendingProviders(providers.filter((provider) => !provider.isPublished));
      // Source 2: seeded-listing claims still awaiting a decision.
      setPendingClaims(claims.filter((claim) => claim.status === "pending"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const approveProvider = async (provider: MarketplaceProvider) => {
    setBusyId(provider.id);
    try {
      await updateProvider(provider.id, { isPublished: true });
      toast.success(`"${provider.name}" אושר ופורסם במרקטפלייס`);
      await load();
    } catch (error) {
      toast.error("אישור נותן השירות נכשל");
      console.error("ClaimsAdmin.approveProvider", error);
    } finally {
      setBusyId(null);
    }
  };

  const rejectProvider = async (provider: MarketplaceProvider) => {
    // A self-onboarded provider is already unpublished; "reject" keeps it hidden.
    // We still call updateProvider to make the action explicit and to normalise
    // the flag in case it drifted. Deletion is a separate action in the
    // "נותני שירות" tab (deliberately not destructive here).
    setBusyId(provider.id);
    try {
      await updateProvider(provider.id, { isPublished: false });
      toast.success(`"${provider.name}" נדחה — נשאר מוסתר מהמרקטפלייס`);
      await load();
    } catch (error) {
      toast.error("דחיית נותן השירות נכשלה");
      console.error("ClaimsAdmin.rejectProvider", error);
    } finally {
      setBusyId(null);
    }
  };

  const decideClaim = async (claim: ProviderClaim, status: "approved" | "rejected") => {
    setBusyId(claim.id);
    try {
      await updateProviderClaimStatus(claim.id, status, claim.providerId);
      toast.success(
        status === "approved"
          ? `הבקשה של "${claim.claimantName}" אושרה — העסק סומן כבבעלות`
          : `הבקשה של "${claim.claimantName}" נדחתה`,
      );
      await load();
    } catch (error) {
      toast.error(status === "approved" ? "אישור הבקשה נכשל" : "דחיית הבקשה נכשלה");
      console.error("ClaimsAdmin.decideClaim", error);
    } finally {
      setBusyId(null);
    }
  };

  const providerName = (providerId: string) =>
    allProviders.find((provider) => provider.id === providerId)?.name;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
        טוען בקשות...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">אישור בקשות נותני שירות</h3>
        <p className="text-sm text-muted-foreground">
          אישור או דחייה של שתי תורי הבקשות: הרשמות עצמיות של נותני שירות חדשים, ובקשות בעלות על עסקים
          שכבר קיימים במרקטפלייס.
        </p>
      </div>

      {/* ── Source 1: self-onboarded providers awaiting publish ─────────────── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <UserRoundPlus className="h-4 w-4 text-leaf-text" />
          <h4 className="font-display text-base font-semibold text-foreground">
            הרשמות חדשות ({pendingProviders.length})
          </h4>
        </div>
        <p className="text-sm text-muted-foreground">
          עסקים שמילאו את טופס ההצטרפות ומחכים לאישור. אישור יפרסם אותם במרקטפלייס.
        </p>

        {pendingProviders.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            אין הרשמות חדשות שממתינות לאישור.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingProviders.map((provider) => (
              <div key={provider.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="font-display text-base font-semibold text-foreground">{provider.name}</h5>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        ממתין לאישור
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      {provider.city && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {provider.city}
                        </span>
                      )}
                      {provider.phone && (
                        <span className="inline-flex items-center gap-1" dir="ltr">
                          <Phone className="h-3.5 w-3.5" />
                          {provider.phone}
                        </span>
                      )}
                    </div>
                    {provider.shortDescription && (
                      <p className="text-sm text-foreground">{provider.shortDescription}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 lg:w-[260px] lg:justify-end">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busyId === provider.id}
                      onClick={() => approveProvider(provider)}
                    >
                      <Check className="h-4 w-4" />
                      אישור ופרסום
                    </Button>
                    <Button
                      variant="soft"
                      size="sm"
                      disabled={busyId === provider.id}
                      onClick={() => rejectProvider(provider)}
                    >
                      <X className="h-4 w-4" />
                      דחייה
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Source 2: seeded-listing ownership claims ──────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-4 w-4 text-leaf-text" />
          <h4 className="font-display text-base font-semibold text-foreground">
            בקשות בעלות על עסקים קיימים ({pendingClaims.length})
          </h4>
        </div>
        <p className="text-sm text-muted-foreground">
          בעלי עסקים שמבקשים לקבל בעלות על רישום קיים. אישור מסמן את העסק כבבעלות מאומתת.
        </p>

        {pendingClaims.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            אין בקשות בעלות שממתינות לטיפול.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingClaims.map((claim) => {
              const target = providerName(claim.providerId) || claim.providerSlug || claim.providerId;
              return (
                <div key={claim.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="font-display text-base font-semibold text-foreground">{claim.claimantName}</h5>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          ממתין
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        עסק מבוקש: <span className="font-medium text-foreground">{target}</span>
                      </p>
                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                        {claim.contactEmail && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Mail className="h-3.5 w-3.5" />
                            {claim.contactEmail}
                          </span>
                        )}
                        {claim.contactPhone && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Phone className="h-3.5 w-3.5" />
                            {claim.contactPhone}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground">
                        אופן אימות בעלות: {claim.verificationMethod}
                      </p>
                      {claim.message && <p className="text-sm text-muted-foreground">{claim.message}</p>}
                      {claim.createdAt && (
                        <p className="text-xs text-muted-foreground">
                          נשלח: {new Date(claim.createdAt).toLocaleString("he-IL")}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 lg:w-[260px] lg:justify-end">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId === claim.id}
                        onClick={() => decideClaim(claim, "approved")}
                      >
                        <Check className="h-4 w-4" />
                        אישור בעלות
                      </Button>
                      <Button
                        variant="soft"
                        size="sm"
                        disabled={busyId === claim.id}
                        onClick={() => decideClaim(claim, "rejected")}
                      >
                        <X className="h-4 w-4" />
                        דחייה
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default ClaimsAdmin;
