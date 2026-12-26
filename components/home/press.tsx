import Image from "next/image";
import { PRESS } from "@/lib/data/home";
import { INTEL_AWARD_CERT_URL } from "@/lib/data/storage-urls";
import { OutLink, Scene, type SceneProps } from "./scene";

const SIZES = "(max-width: 820px) 94vw, (max-width: 1240px) 80vw, 990px";

export function Press(scene: SceneProps) {
  return (
    <Scene {...scene} label="Press and awards">
      <div className="wipe columns" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ left: `${(i / 7) * 100}%` }} />)}
      </div>
      <article className="beat">
        <div className="shown" data-tear>
          <Image
            src="/images/press/dicoding-coding-camp.png"
            width={1200}
            height={630}
            alt="Habibi featured in the Dicoding Coding Camp story"
            sizes={SIZES}
          />
        </div>
        <div className="say">
          <h2>{PRESS.story.title}</h2>
          <p>{PRESS.story.text}</p>
          <OutLink className="btn hollow" href={PRESS.story.url}>{PRESS.story.label}</OutLink>
        </div>
      </article>
      <article className="beat flip">
        <div className="shown" data-tear>
          <Image
            src={INTEL_AWARD_CERT_URL}
            width={2167}
            height={1500}
            alt="Intel AI Global Impact Festival 2025 certificate: Country Award Winner, Indonesia, for the project Agrify"
            sizes={SIZES}
          />
        </div>
        <div className="say">
          <h2>{PRESS.award.title}</h2>
          <p>{PRESS.award.text}</p>
          <OutLink className="btn hollow" href={PRESS.award.url}>{PRESS.award.label}</OutLink>
        </div>
      </article>
    </Scene>
  );
}
