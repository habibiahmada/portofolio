import { CopyButton } from "./copy-button";
import { OutLink, Scene, type SceneProps } from "./scene";

const EMAIL = "contact@habibiahmada.dev";

export function Contact(scene: SceneProps) {
  return (
    <Scene {...scene} labelledBy="contact-title">
      <canvas className="net" aria-hidden="true" />
      <div className="contact-inner">
        <h2 id="contact-title"><a className="huge" href={`mailto:${EMAIL}`}><span>Let&apos;s talk</span></a></h2>
        <div className="contact-row">
          <p>Write to {EMAIL} with what you are building and when you need it, and I will reply with clear next steps.</p>
          <div className="actions">
            <CopyButton className="btn" text={EMAIL}>Copy email address</CopyButton>
            <OutLink className="btn hollow" href="/data/cv/cv-habibi.pdf">Open my CV</OutLink>
          </div>
        </div>
      </div>
    </Scene>
  );
}
