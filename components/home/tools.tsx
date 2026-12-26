import Image from "next/image";
import type { HomeTool } from "@/lib/data/home";
import { CopyButton } from "./copy-button";
import { OutLink, Scene, type SceneProps } from "./scene";

const COUNT_WORDS = ["", "One tool", "Two tools", "Three tools", "Four tools", "Five tools", "Six tools"];

export function Tools({ tools, ...scene }: SceneProps & { tools: HomeTool[] }) {
  return (
    <Scene {...scene} labelledBy="tools-title">
      <div className="wipe strips" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ top: `${(i / 9) * 100}%` }} />)}
      </div>
      <div className="tools-inner">
        <div className="tools-head">
          <h2 id="tools-title">Built in public, free to fork</h2>
          <p className="lead">
            {COUNT_WORDS[tools.length] ?? `${tools.length} tools`} I maintain on GitHub under the MIT license.
          </p>
        </div>
        <ul className="folders">
          {tools.map((tool) => (
            <li className="tool" id={`tool-${tool.id}`} key={tool.id}>
              <h3><a className="tab" href={`#tool-${tool.id}`}>{tool.name}</a></h3>
              <div className="card">
                <div className="preview">
                  <Image
                    src={tool.image}
                    width={1200}
                    height={630}
                    alt={`${tool.name} preview`}
                    sizes="(max-width: 820px) 92vw, 790px"
                  />
                </div>
                <div className="card-text">
                  <p className="kind">{tool.kind}</p>
                  <p className="does">{tool.text}</p>
                  <p className="facts">{tool.facts}</p>
                </div>
                <div className="links">
                  {tool.site && (
                    <OutLink className="btn small" href={tool.site.url} about={tool.name}>{tool.site.label}</OutLink>
                  )}
                  <OutLink className="btn hollow small" href={tool.repoUrl} about={tool.name}>Source code</OutLink>
                  {tool.install && (
                    <CopyButton className="btn hollow small command" text={tool.install}>{`Copy "${tool.install}"`}</CopyButton>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}
