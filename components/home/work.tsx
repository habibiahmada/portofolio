import Image from "next/image";
import Link from "next/link";
import type { HomeProject } from "@/lib/data/home";
import { OutLink, Scene, type SceneProps } from "./scene";

export function Work({ projects, ...scene }: SceneProps & { projects: HomeProject[] }) {
  return (
    <Scene {...scene} labelledBy="work-title">
      <h2 id="work-title" className="stage-title">Featured projects</h2>
      <div className="projects">
        {projects.map((project, i) => (
          <article className="project" key={project.id}>
            <div className="info">
              <h3>{project.name}</h3>
              {project.result && <p className="result">{project.result}</p>}
              <p className="story-text">{project.story}</p>
              {project.role && <p className="role">{project.role}</p>}
              <div className="links">
                {project.slug && (
                  <Link className="btn small" href={`/projects/${project.slug}`} transitionTypes={["nav-forward"]}>
                    Read the case study<span className="sr-only">: {project.name}</span>
                  </Link>
                )}
                {project.liveUrl && (
                  <OutLink className="btn hollow small" href={project.liveUrl} about={project.name}>Visit the site</OutLink>
                )}
                {i === projects.length - 1 && (
                  <Link className="btn hollow small phone-only" href="/projects">All projects</Link>
                )}
              </div>
            </div>
            <div className="media" data-tear>
              <Image
                src={project.image}
                width={1200}
                height={630}
                alt={`${project.name} preview`}
                sizes="(max-width: 820px) 90vw, (max-width: 1240px) 52vw, 644px"
              />
            </div>
          </article>
        ))}
      </div>
      <div className="stage-nav">
        {/* Only shown with motion, where the scroll engine makes these buttons work. */}
        <div className="jump" role="group" aria-label="Jump to a project">
          {projects.map((project, i) => (
            <button type="button" key={project.id} aria-label={`${i + 1} ${project.name}`}>
              <span className="num">{i + 1}</span>
              <span className="name">{project.name}</span>
            </button>
          ))}
        </div>
        <Link className="btn hollow small" href="/projects">All projects</Link>
      </div>
    </Scene>
  );
}
