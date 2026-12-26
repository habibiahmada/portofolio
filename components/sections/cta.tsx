import { ContactPanel } from "@/components/contact-panel";
import { NodeNetworkLazy } from "@/components/ui/node-network-lazy";

export function CTA() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="relative overflow-hidden px-(--pad) py-24 md:py-36">
      <NodeNetworkLazy />
      <ContactPanel titleId="cta-title" />
    </section>
  );
}
