import Image from "next/image";
import { Scene, type SceneProps } from "./scene";

export function Hero(scene: SceneProps) {
  return (
    <Scene {...scene} label="Introduction">
      <canvas className="net" aria-hidden="true" />
      <div className="portrait" data-tear>
        <Image
          src="/images/glitch-hero.webp"
          width={1024}
          height={1536}
          alt=""
          preload
          fetchPriority="high"
          quality={60}
          sizes="(max-width: 820px) 40vh, min(79vh, 720px)"
        />
      </div>
      <div className="hero-copy">
        <h1>
          Building software that <em>solves</em> real <em>problems.</em>
        </h1>
        <p>Full-stack developer in Karawang, strongest on the frontend. Open to freelance and full-time.</p>
        <div className="actions">
          <a className="btn" href="#work">See my projects</a>
          <a className="btn hollow" href="mailto:contact@habibiahmada.dev">Email me</a>
        </div>
      </div>
    </Scene>
  );
}
