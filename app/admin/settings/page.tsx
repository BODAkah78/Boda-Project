import { AdminSettingsClient } from "@/components/admin/admin-settings-client";
import { getPlatformConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Settings" };

export default async function AdminSettingsPage() {
  const config = await getPlatformConfig();
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Global Settings
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Gateway fees, anti-whale threshold, commission rates
      </p>
      <div className="mt-6">
        <AdminSettingsClient initial={config} />
      </div>
    </div>
  );
}
