import { PageShell } from "@/components/ui/page-shell";

/** Credly badge for AWS Certified AI Practitioner (AIF-C01, issued 28 Nov 2026). */
const BADGE_ID = "59028078-e38e-46c2-972c-cc07b3488267";

/**
 * Only the verified Credly badge, centered under the Process section.
 * Renders the iframe Credly's embed.js would inject, without loading that
 * script: no third-party JS on the home page, native lazy loading, and the
 * badge survives client-side navigation (embed.js scans the page only once).
 */
export function CertificationBadge() {
  return (
    <section
      aria-label="AWS Certified AI Practitioner badge"
      className="w-full pb-16 md:pb-24"
    >
      <PageShell wide>
        <div className="flex justify-center">
          <iframe
            src={`https://www.credly.com/embedded_badge/${BADGE_ID}`}
            title="AWS Certified AI Practitioner badge on Credly"
            width={150}
            height={270}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block border-0"
          />
        </div>
      </PageShell>
    </section>
  );
}
