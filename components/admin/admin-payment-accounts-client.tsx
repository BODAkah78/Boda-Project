"use client";

import { NeonButton } from "@/components/ui/neon-button";
import { cn } from "@/lib/utils";
import type { PlatformPaymentType } from "@prisma/client";
import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const fieldClass =
  "w-full rounded-lg border border-red-500/35 bg-black/45 px-3 py-2 text-white outline-none transition focus:border-red-400 focus:shadow-[0_0_12px_rgba(239,68,68,0.25)]";

export type PlatformPaymentAccountRow = {
  id: string;
  type: PlatformPaymentType;
  accountName: string;
  accountNumber: string;
  isActive: boolean;
  notes: string | null;
  createdAt: string | Date;
};

const TYPE_LABELS: Record<PlatformPaymentType, string> = {
  INSTAPAY: "InstaPay",
  WALLET: "Wallet",
  BANK: "Bank Account",
};

export function AdminPaymentAccountsClient({
  initialAccounts,
}: {
  initialAccounts: PlatformPaymentAccountRow[];
}) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<PlatformPaymentType>("INSTAPAY");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setEditingId(null);
    setType("INSTAPAY");
    setAccountName("");
    setAccountNumber("");
    setNotes("");
    setIsActive(true);
  }

  function startEdit(row: PlatformPaymentAccountRow) {
    setEditingId(row.id);
    setType(row.type);
    setAccountName(row.accountName);
    setAccountNumber(row.accountNumber);
    setNotes(row.notes ?? "");
    setIsActive(row.isActive);
    setMsg(null);
    setError(null);
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    setError(null);

    const payload = {
      type,
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      notes: notes.trim() || null,
      isActive,
    };

    try {
      const res = await fetch(
        editingId
          ? `/api/admin/payment-accounts/${editingId}`
          : "/api/admin/payment-accounts",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as {
        error?: string;
        account?: PlatformPaymentAccountRow;
      };

      if (!res.ok || !data.account) {
        setError(data.error ?? "Save failed");
        return;
      }

      if (editingId) {
        setAccounts((prev) =>
          prev.map((a) => (a.id === editingId ? data.account! : a))
        );
        setMsg("Account updated.");
      } else {
        setAccounts((prev) => [data.account!, ...prev]);
        setMsg("Account added.");
      }
      resetForm();
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this payment account?")) return;
    setError(null);
    const res = await fetch(`/api/admin/payment-accounts/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Delete failed");
      return;
    }
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    if (editingId === id) resetForm();
    setMsg("Account deleted.");
    router.refresh();
  }

  async function toggleActive(row: PlatformPaymentAccountRow) {
    const res = await fetch(`/api/admin/payment-accounts/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    const data = (await res.json()) as { account?: PlatformPaymentAccountRow };
    if (res.ok && data.account) {
      setAccounts((prev) =>
        prev.map((a) => (a.id === row.id ? data.account! : a))
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-red-500/25 bg-black/40 p-5 shadow-[0_0_20px_rgba(239,68,68,0.08)]">
        <h2 className="font-display text-lg font-semibold text-red-300">
          {editingId ? "Edit payment account" : "Add payment account"}
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Global Tipper receiving accounts for InstaPay, wallets, and banks.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Gateway Type">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as PlatformPaymentType)}
              className={fieldClass}
            >
              <option value="INSTAPAY">InstaPay</option>
              <option value="WALLET">Wallet (Vodafone Cash / Meeza)</option>
              <option value="BANK">Bank Account</option>
            </select>
          </Field>

          <Field label="Account Name">
            <input
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="Tipper Operations"
              className={fieldClass}
            />
          </Field>

          <Field label="Account Details / Number">
            <input
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="IPA / mobile / IBAN"
              className={fieldClass}
              dir="ltr"
            />
          </Field>

          <Field label="Notes (optional)">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal note"
              className={fieldClass}
            />
          </Field>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-red-500"
          />
          Active (visible for operations)
        </label>

        <div className="mt-5 flex flex-wrap gap-2">
          <NeonButton
            variant="danger"
            isLoading={saving}
            onClick={() => void save()}
            className="shadow-[0_0_14px_rgba(239,68,68,0.3)]"
          >
            {editingId ? "Update Account" : "Add Account"}
          </NeonButton>
          {editingId ? (
            <NeonButton variant="ghost" onClick={resetForm}>
              Cancel edit
            </NeonButton>
          ) : null}
        </div>

        {msg ? <p className="mt-3 text-sm text-emerald-300">{msg}</p> : null}
        {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
      </div>

      <div className="rounded-xl border border-red-500/20 bg-black/30">
        <div className="border-b border-red-500/15 px-4 py-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Platform payment accounts ({accounts.length})
          </h3>
        </div>

        {accounts.length === 0 ? (
          <p className="px-4 py-8 text-sm text-zinc-500">
            No accounts yet. Add InstaPay, wallet, or bank details above.
          </p>
        ) : (
          <ul className="divide-y divide-red-500/10">
            {accounts.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {row.accountName}
                    </span>
                    <span className="rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-red-300">
                      {TYPE_LABELS[row.type]}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] uppercase",
                        row.isActive
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-zinc-700/40 text-zinc-500"
                      )}
                    >
                      {row.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-400" dir="ltr">
                    {row.accountNumber}
                  </p>
                  {row.notes ? (
                    <p className="mt-0.5 text-xs text-zinc-600">{row.notes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleActive(row)}
                    className="rounded-lg border border-red-500/25 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-red-400 hover:text-red-300"
                  >
                    {row.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(row)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 px-2.5 py-1.5 text-xs text-red-300 transition hover:bg-red-500/10 hover:shadow-[0_0_10px_rgba(239,68,68,0.25)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(row.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-xs text-red-400 transition hover:bg-red-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm text-zinc-400">{label}</label>
      {children}
    </div>
  );
}
