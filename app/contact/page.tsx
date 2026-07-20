import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import Link from "next/link";

export const metadata = {
  title: "Contact",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card glow className="space-y-4 text-center">
        <h1 className="font-display text-3xl font-bold text-neon text-neon-glow">
          Contact
        </h1>
        <p className="text-zinc-400">
          Questions about tips, KYC, or payouts? Reach Tipper support at{" "}
          <a
            href="mailto:support@tipper.eg"
            className="text-neon hover:underline"
          >
            support@tipper.eg
          </a>
          .
        </p>
        <Link href="/">
          <NeonButton variant="outline">Back home</NeonButton>
        </Link>
      </Card>
    </div>
  );
}
