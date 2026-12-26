import { ContactPanel } from "@/components/contact-panel";
import { Scene, type SceneProps } from "./scene";

export function Contact(scene: SceneProps) {
  return (
    <Scene {...scene} labelledBy="contact-title">
      <canvas className="net" aria-hidden="true" />
      <ContactPanel titleId="contact-title" />
    </Scene>
  );
}
