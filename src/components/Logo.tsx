import Link from "next/link";
import { storeInfo } from "@/data/store-info";

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 group ${className}`}>
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-brand-red text-white font-display font-extrabold text-lg shadow-[0_0_0_3px_var(--color-brand-yellow)] transition-transform group-hover:scale-105">
        D
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display font-extrabold text-xl tracking-wide text-brand-yellow">
          {storeInfo.name.toUpperCase()}
        </span>
        <span className="whitespace-nowrap text-[10px] uppercase tracking-[0.08em] sm:tracking-[0.2em] text-brand-cream/70">
          {storeInfo.tagline}
        </span>
      </span>
    </Link>
  );
}
