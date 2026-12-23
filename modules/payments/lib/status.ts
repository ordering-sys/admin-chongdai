import type { PaymentStatus } from "@/lib/supabase/database.types";
import type { Tone } from "@/components/ui";

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "jade" },
  pending: { label: "Pending", tone: "gold" },
  expired: { label: "Expired", tone: "sand" },
  refunded: { label: "Refunded", tone: "rose" },
};

export const PROVIDER_LABEL = { bakong: "Bakong", sandbox: "Sandbox", aba_payway: "ABA PayWay" } as const;
