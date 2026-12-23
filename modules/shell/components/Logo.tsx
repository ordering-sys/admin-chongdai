import Image from "next/image";
import { cn } from "@/lib/format";

export function Logo({ dark = true }: { dark?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Image
        src={dark ? "/brand/logo-horizontal-on-dark.svg" : "/brand/logo-horizontal-on-light.svg"}
        alt="ចងដៃ Chongdai"
        width={384}
        height={136}
        unoptimized
        priority
        className="h-10 w-auto"
      />
      <span className={cn("text-xs", dark ? "text-gold-light" : "text-gold-ink")}>Admin console</span>
    </div>
  );
}
