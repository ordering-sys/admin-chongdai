import Image from "next/image";

/** The green logo; both versions are in the page so dark mode swaps them without a flash. */
export function Logo() {
  const logo = { width: 384, height: 136, unoptimized: true, priority: true };
  return (
    <div className="flex flex-col items-start gap-1">
      <Image {...logo} src="/brand/logo-horizontal-green-on-light.svg" alt="ចងដៃ Chongdai" className="h-11 w-auto night:hidden" />
      <Image {...logo} src="/brand/logo-horizontal-green-on-dark.svg" alt="ចងដៃ Chongdai" className="hidden h-11 w-auto night:block" />
      <span className="pl-2 text-sm text-muted">Admin console</span>
    </div>
  );
}
