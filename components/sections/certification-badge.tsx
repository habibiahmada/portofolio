import Image from "next/image";
import { PageShell } from "@/components/ui/page-shell";
import { cn } from "@/lib/utils";

/** Credly badge for AWS Certified AI Practitioner (AIF-C01, issued 28 Nov 2026). */
const BADGE_ID = "59028078-e38e-46c2-972c-cc07b3488267";

/**
 * The verified badge image, linked to Credly's public verification page.
 * The image is self-hosted (copied from Credly's 600x600 badge PNG) instead of
 * Credly's embed iframe: the iframe rendered the badge at ~100px and added a
 * truncated title and issuer line that a cross-origin frame does not let us
 * style. `className` sets the rendered width; `sizes` must match it.
 */
export function AwsBadgeLink({
  className,
  sizes,
}: {
  className: string;
  sizes: string;
}) {
  return (
    <a
      href={`https://www.credly.com/badges/${BADGE_ID}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block shrink-0 rounded-2xl motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-[1.04] active:scale-[0.98]"
    >
      <Image
        src="/images/badges/aws-certified-ai-practitioner.png"
        alt="AWS Certified AI Practitioner badge, verify on Credly"
        width={600}
        height={600}
        sizes={sizes}
        loading="lazy"
        className={cn("block h-auto", className)}
      />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** Home page: only the badge, centered under the Process section. */
export function CertificationBadge() {
  return (
    <section
      aria-label="AWS Certified AI Practitioner badge"
      className="w-full pb-16 md:pb-24"
    >
      <PageShell wide>
        <div className="flex justify-center">
          <AwsBadgeLink
            className="w-48 sm:w-56 md:w-64"
            sizes="(min-width: 768px) 256px, (min-width: 640px) 224px, 192px"
          />
        </div>
      </PageShell>
    </section>
  );
}
