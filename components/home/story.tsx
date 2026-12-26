import Link from "next/link";
import { CHAPTERS } from "@/lib/data/home";
import { Drawing } from "./drawings";
import { Scene, type SceneProps } from "./scene";

export function Story(scene: SceneProps) {
  return (
    <Scene {...scene} labelledBy="story-title">
      <div className="wipe jaws" aria-hidden="true"><i /><i /></div>
      <div className="story-inner">
        <h2 id="story-title">How I got here</h2>
        <ol className="chapters">
          {CHAPTERS.map((chapter, i) => (
            <li className="chapter" key={chapter.title}>
              <p className="year"><b>{chapter.year}</b> <span>{chapter.when}</span></p>
              <div className="words">
                <h3>{chapter.title}</h3>
                <p>{chapter.text}</p>
                {i === CHAPTERS.length - 1 && (
                  <div className="links">
                    <a className="btn small" href="#contact">Talk to me</a>
                    <Link className="btn hollow small" href="/about">Full About page</Link>
                  </div>
                )}
              </div>
              <div className="frame"><Drawing id={chapter.drawing} /></div>
            </li>
          ))}
        </ol>
      </div>
    </Scene>
  );
}
