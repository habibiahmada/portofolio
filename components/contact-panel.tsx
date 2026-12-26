import { ControlIcon } from "@/components/ui/control-icon";
import { CopyButton } from "@/components/home/copy-button";
import { OutLink } from "@/components/home/scene";
import "./contact-panel.css";

const EMAIL = "contact@habibiahmada.dev";

export function ContactPanel({ titleId }: { titleId: string }) {
  return (
    <div className="contact-inner">
      <div>
        <h2 id={titleId} className="huge"><span>Got something to build?</span></h2>
        <p className="contact-lead">
          A full-time role, a freelance project, or an idea that still needs shape. A few lines are enough to start.
        </p>
      </div>
      <ul className="reach">
        <li>
          <a href={`mailto:${EMAIL}`}><span className="way">Email</span><span className="value">{EMAIL}</span></a>
          <CopyButton icon className="copy" text={EMAIL}>Copy email address</CopyButton>
        </li>
        <li>
          <OutLink href="https://www.linkedin.com/in/habibiahmada">
            <span className="way">LinkedIn</span><span className="value">in/habibiahmada</span><ControlIcon name="out" />
          </OutLink>
        </li>
        <li>
          <OutLink href="/data/cv/cv-habibi.pdf">
            <span className="way">CV</span><span className="value">Read the PDF</span><ControlIcon name="out" />
          </OutLink>
        </li>
      </ul>
    </div>
  );
}
