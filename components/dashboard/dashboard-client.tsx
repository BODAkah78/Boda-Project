"use client";

import { SubscriptionTiers } from "@/components/billing/subscription-tiers";
import { PaymentSettingsForm } from "@/components/payments/payment-settings-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge, tierBadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PaymentMethodsFormValues } from "@/lib/payment-methods";
import { EMPTY_PAYMENT_METHODS } from "@/lib/payment-methods";
import { cn, formatEgp, formatEgpPrecise } from "@/lib/utils";
import { Crown } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const fieldClass =
  "w-full rounded-lg border border-neon/25 bg-black/40 px-3.5 py-2.5 text-white outline-none transition focus:border-neon focus:shadow-neon-sm";

type DashboardUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  tipperId: string;
  bio: string | null;
  role: string;
  kycStatus: string;
  isDonorVerified: boolean;
  bonusTotal: number;
  socialLinks: { platform: string; url: string }[];
  streamerProfile: {
    tier: "FREE" | "SILVER" | "GOLD";
    totalEarnings: number;
    optOutLeaderboard: boolean;
    obsOverlayEnabled: boolean;
  } | null;
  bonusPoints: { points: number; reason: string; createdAt: Date | string }[];
  /** Supporter wallets for fast tipping (User.paymentMethods) */
  tippingMethods?: PaymentMethodsFormValues;
  /** Streamer payout destinations (StreamerProfile.payoutMethod) */
  payoutMethods?: PaymentMethodsFormValues;
};

type DonationRow = {
  id: string;
  amount: number;
  message: string | null;
  status: string;
  createdAt: string;
  streamer?: { tipperId: string; name: string | null };
  donor?: { tipperId: string; name: string | null };
  streamerPayoutAmount?: number;
};

export function DashboardClient({
  user,
  initialTab,
}: {
  user: DashboardUser;
  initialTab?: string;
}) {
  const { update } = useSession();
  const defaultTab =
    initialTab &&
    [
      "profile",
      "payments",
      "donations",
      "bonus",
      "kyc",
      "payouts",
      "subscriptions",
    ].includes(initialTab)
      ? initialTab
      : "profile";

  const [name, setName] = useState(user.name ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [tipperId, setTipperId] = useState(user.tipperId);
  const [image, setImage] = useState(user.image ?? "");
  const [streamerOptOut, setStreamerOptOut] = useState(
    user.streamerProfile?.optOutLeaderboard ?? false
  );
  const [obsEnabled, setObsEnabled] = useState(
    user.streamerProfile?.obsOverlayEnabled ?? false
  );
  const [socialText, setSocialText] = useState(
    user.socialLinks.map((s) => `${s.platform}|${s.url}`).join("\n")
  );
  const [tipperIdStatus, setTipperIdStatus] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [sentDonations, setSentDonations] = useState<DonationRow[]>([]);
  const [receivedDonations, setReceivedDonations] = useState<DonationRow[]>([]);
  const [donationsLoading, setDonationsLoading] = useState(false);

  const [kycUrl, setKycUrl] = useState("");
  const [kycMsg, setKycMsg] = useState<string | null>(null);

  const [payoutAmount, setPayoutAmount] = useState("100");
  const [payoutMsg, setPayoutMsg] = useState<string | null>(null);
  const [payoutLimits, setPayoutLimits] = useState<{
    remainingTodayEgp: number;
    maxPayoutAmountEgp: number;
  } | null>(null);

  const tippingMethods = user.tippingMethods ?? EMPTY_PAYMENT_METHODS;
  const payoutMethods = user.payoutMethods ?? EMPTY_PAYMENT_METHODS;

  // Debounced tipperId check
  useEffect(() => {
    if (tipperId === user.tipperId) {
      setTipperIdStatus(null);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(
        `/api/profile/check-tipper-id?tipperId=${encodeURIComponent(tipperId)}`
      );
      const data = (await res.json()) as {
        available: boolean;
        reason?: string;
      };
      setTipperIdStatus(
        data.available ? "Available" : data.reason ?? "Unavailable"
      );
    }, 300);
    return () => clearTimeout(t);
  }, [tipperId, user.tipperId]);

  const loadDonations = useCallback(async () => {
    setDonationsLoading(true);
    try {
      const sentRes = await fetch("/api/donations/history?type=sent&page=1");
      if (sentRes.ok) {
        const data = (await sentRes.json()) as { donations: DonationRow[] };
        setSentDonations(data.donations);
      }
      if (user.role === "STREAMER") {
        const recvRes = await fetch(
          "/api/donations/history?type=received&page=1"
        );
        if (recvRes.ok) {
          const data = (await recvRes.json()) as { donations: DonationRow[] };
          setReceivedDonations(data.donations);
        }
      }
    } finally {
      setDonationsLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    void loadDonations();
  }, [loadDonations]);

  useEffect(() => {
    if (user.role !== "STREAMER") return;
    void fetch("/api/payouts")
      .then((r) => r.json())
      .then((data: { limits?: { remainingTodayEgp: number; maxPayoutAmountEgp: number } }) => {
        if (data.limits) setPayoutLimits(data.limits);
      })
      .catch(() => undefined);
  }, [user.role]);

  async function saveProfile() {
    setSaving(true);
    setSaveMsg(null);
    const socialLinks = socialText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [platform, ...rest] = line.split("|");
        return { platform: platform?.trim() ?? "", url: rest.join("|").trim() };
      })
      .filter((l) => l.platform && l.url);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bio,
          tipperId,
          image: image || null,
          streamerOptOutLeaderboard: streamerOptOut,
          obsOverlayEnabled: obsEnabled,
          socialLinks,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSaveMsg(data.error ?? "Save failed");
        return;
      }
      setSaveMsg("Profile saved.");
      await update();
    } catch {
      setSaveMsg("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function submitKyc() {
    setKycMsg(null);
    try {
      const res = await fetch("/api/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idImageUrl: kycUrl }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setKycMsg(data.error ?? "Upload failed");
        return;
      }
      setKycMsg(data.message ?? "KYC submitted for review.");
      await update();
    } catch {
      setKycMsg("Network error");
    }
  }

  async function requestPayout() {
    setPayoutMsg(null);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(payoutAmount) }),
      });
      const data = (await res.json()) as {
        error?: string;
        limits?: { remainingTodayEgp: number; maxPayoutAmountEgp: number };
      };
      if (!res.ok) {
        setPayoutMsg(data.error ?? "Payout request failed");
        return;
      }
      setPayoutMsg("Payout request submitted.");
      if (data.limits) setPayoutLimits(data.limits);
    } catch {
      setPayoutMsg("Network error");
    }
  }

  function onAvatarFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSaveMsg("Avatar must be an image file.");
      return;
    }
    if (file.size > 1_500_000) {
      setSaveMsg("Avatar must be under 1.5MB for inline upload.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
        setSaveMsg("Avatar loaded — click Save Profile to apply.");
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <Tabs defaultValue={defaultTab}>
      <TabsList>
        <TabsTrigger value="profile">Profile Settings</TabsTrigger>
        <TabsTrigger value="payments">Payment Methods</TabsTrigger>
        <TabsTrigger value="donations">Donation History</TabsTrigger>
        <TabsTrigger value="bonus">Bonus Points</TabsTrigger>
        <TabsTrigger value="kyc">KYC Upload</TabsTrigger>

        {user.role === "STREAMER" || user.role === "SUPER_ADMIN" ? (
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        ) : null}

        {user.role === "STREAMER" || user.role === "SUPER_ADMIN" ? (
          <TabsTrigger
            value="subscriptions"
            className="inline-flex items-center gap-1.5 text-neon hover:text-neon data-[state=active]:shadow-[0_0_10px_#A855F7]"
          >
            <Crown className="h-4 w-4" />
            Subscriptions
          </TabsTrigger>
        ) : null}
      </TabsList>

      <TabsContent value="profile">
        <Card glow className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar src={image || user.image} name={name} size="lg" ring />
            <div>
              <p className="font-display text-lg text-white">@{tipperId}</p>
              <p className="text-sm text-zinc-400">{user.email}</p>
              <Badge className="mt-1" variant="neon">
                {user.role}
              </Badge>
            </div>
          </div>

          <Field label="Display name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field
            label="Tipper ID"
            hint={tipperIdStatus ?? "Letters, numbers, underscores — min 4"}
          >
            <input
              value={tipperId}
              onChange={(e) => setTipperId(e.target.value.toLowerCase())}
              className={fieldClass}
            />
          </Field>
          <Field label="Bio">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={500}
              className={cn(fieldClass, "resize-none")}
            />
          </Field>
          <Field label="Avatar URL or upload">
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://…"
              className={cn(fieldClass, "mb-2")}
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => onAvatarFile(e.target.files?.[0] ?? null)}
              className="text-sm text-zinc-400"
            />
          </Field>
          <Field
            label="Social links"
            hint="One per line: platform|https://url"
          >
            <textarea
              value={socialText}
              onChange={(e) => setSocialText(e.target.value)}
              rows={4}
              className={cn(fieldClass, "font-mono text-sm")}
              placeholder="twitter|https://twitter.com/you"
            />
          </Field>

          {user.streamerProfile ? (
            <div className="space-y-3 rounded-xl border border-neon/20 bg-black/30 p-4">
              <p className="font-display text-sm text-neon">Streamer settings</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant={tierBadgeVariant(user.streamerProfile.tier)}>
                  {user.streamerProfile.tier}
                </Badge>
                <Badge variant="default">
                  Earnings {formatEgp(user.streamerProfile.totalEarnings)}
                </Badge>
              </div>
              <label className="flex items-center gap-3 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={streamerOptOut}
                  onChange={(e) => setStreamerOptOut(e.target.checked)}
                  className="accent-neon"
                />
                Hide me from Top Streamers leaderboard
              </label>
              <label className="flex items-center gap-3 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={obsEnabled}
                  onChange={(e) => setObsEnabled(e.target.checked)}
                  className="accent-neon"
                />
                Enable OBS overlay (configure TTS & URL in Streamer Hub)
              </label>
              <Link href="/streamer" className="text-sm text-neon hover:underline">
                Open Streamer Hub →
              </Link>
            </div>
          ) : user.role === "USER" ? (
            <Link href="/onboarding/streamer">
              <NeonButton variant="outline">Become a Streamer</NeonButton>
            </Link>
          ) : null}

          {saveMsg ? (
            <p className="text-sm text-neon">{saveMsg}</p>
          ) : null}
          <NeonButton onClick={() => void saveProfile()} isLoading={saving}>
            Save Profile
          </NeonButton>
        </Card>
      </TabsContent>

      <TabsContent value="payments">
        <PaymentSettingsForm
          purpose="tipping"
          initialValues={tippingMethods}
          title="Payment Methods"
          description="Save Vodafone Cash, InstaPay, or Meeza for faster tipping as a supporter."
        />
      </TabsContent>

      <TabsContent value="donations">
        <Card className="space-y-6">
          <div>
            <h3 className="font-display font-semibold text-white">Tips sent</h3>
            {donationsLoading ? (
              <p className="mt-2 text-sm text-zinc-500">Loading…</p>
            ) : sentDonations.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">No donations sent yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-neon/10">
                {sentDonations.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <Link
                        href={`/${d.streamer?.tipperId}`}
                        className="text-neon hover:underline"
                      >
                        @{d.streamer?.tipperId}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        {new Date(d.createdAt).toLocaleString()} · {d.status}
                      </p>
                    </div>
                    <span className="font-display text-neon">
                      {formatEgpPrecise(d.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {user.role === "STREAMER" ? (
            <div>
              <h3 className="font-display font-semibold text-white">
                Tips received
              </h3>
              {receivedDonations.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">
                  No donations received yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-neon/10">
                  {receivedDonations.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between py-3 text-sm"
                    >
                      <div>
                        <p className="text-white">
                          from @{d.donor?.tipperId ?? "unknown"}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {d.message || "No message"} · {d.status}
                        </p>
                      </div>
                      <span className="font-display text-neon">
                        {formatEgpPrecise(d.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </Card>
      </TabsContent>

      <TabsContent value="bonus">
        <Card>
          <p className="text-sm text-zinc-400">Total bonus points</p>
          <p className="font-display text-4xl font-bold text-neon">
            {user.bonusTotal}
          </p>
          <ul className="mt-6 divide-y divide-neon/10">
            {user.bonusPoints.length === 0 ? (
              <li className="py-4 text-sm text-zinc-500">No bonus history.</li>
            ) : (
              user.bonusPoints.map((b, i) => (
                <li
                  key={`${b.reason}-${i}`}
                  className="flex justify-between py-3 text-sm"
                >
                  <span className="text-zinc-300">{b.reason}</span>
                  <span className="text-neon">+{b.points}</span>
                </li>
              ))
            )}
          </ul>
        </Card>
      </TabsContent>

      <TabsContent value="kyc">
        <Card className="space-y-4">
          <p className="text-sm text-zinc-400">
            Current status:{" "}
            <Badge variant="warning">{user.kycStatus}</Badge>
            {user.isDonorVerified ? (
              <Badge variant="success" className="ml-2">
                Donor verified
              </Badge>
            ) : null}
          </p>
          <p className="text-sm text-zinc-400">
            Upload a hosted image URL of your national ID for donor verification
            (large tips) or streamer KYC.
          </p>
          <Field label="ID image URL">
            <input
              value={kycUrl}
              onChange={(e) => setKycUrl(e.target.value)}
              placeholder="https://…"
              className={fieldClass}
            />
          </Field>
          {kycMsg ? <p className="text-sm text-neon">{kycMsg}</p> : null}
          <NeonButton onClick={() => void submitKyc()}>
            Submit for Review
          </NeonButton>
        </Card>
      </TabsContent>

      {user.role === "STREAMER" || user.role === "SUPER_ADMIN" ? (
        <TabsContent value="payouts">
          <div className="space-y-6">
            <PaymentSettingsForm
              purpose="payout"
              initialValues={payoutMethods}
              title="Payout Methods"
              description="Where Tipper sends your streamer earnings (Vodafone Cash, InstaPay, Meeza)."
            />

            <Card className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Request payout
              </h3>
              <p className="text-sm text-zinc-400">
                Available earnings:{" "}
                <span className="text-neon">
                  {formatEgp(user.streamerProfile?.totalEarnings ?? 0)}
                </span>
              </p>
              {payoutLimits ? (
                <p className="text-xs text-zinc-500">
                  Daily remaining: {formatEgp(payoutLimits.remainingTodayEgp)} / max{" "}
                  {formatEgp(payoutLimits.maxPayoutAmountEgp)}
                </p>
              ) : null}
              <Field label="Payout amount (EGP)">
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className={fieldClass}
                />
              </Field>
              {payoutMsg ? (
                <p className="text-sm text-neon">{payoutMsg}</p>
              ) : null}
              <NeonButton onClick={() => void requestPayout()}>
                Request Payout
              </NeonButton>
            </Card>
          </div>
        </TabsContent>
      ) : null}

      {(user.role === "STREAMER" || user.role === "SUPER_ADMIN") &&
      user.streamerProfile ? (
        <TabsContent value="subscriptions">
          <SubscriptionTiers currentTier={user.streamerProfile.tier} />
        </TabsContent>
      ) : user.role === "SUPER_ADMIN" || user.role === "STREAMER" ? (
        <TabsContent value="subscriptions">
          <Card className="space-y-3">
            <p className="font-display text-lg text-white">Subscriptions</p>
            <p className="text-sm text-zinc-400">
              No streamer profile on this account. Open a streamer account to
              manage tiers, or use the Admin panel.
            </p>
            <Link href="/admin" className="text-sm text-neon hover:underline">
              Go to Admin Panel →
            </Link>
          </Card>
        </TabsContent>
      ) : null}
    </Tabs>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm text-zinc-300">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}
