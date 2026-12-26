import { STEPS } from "@/lib/data/home";
import { Drawing } from "./drawings";
import { Scene, type SceneProps } from "./scene";

export function Process(scene: SceneProps) {
  return (
    <Scene {...scene} labelledBy="process-title">
      <div className="panel">
        <h2 id="process-title">How I work, from brief to launch</h2>
        <div className="track">
          <div className="walk" aria-hidden="true"><i /></div>
          <ol className="steps">
            {STEPS.map((step) => (
              <li className="step" key={step.title}>
                <div className="shot"><Drawing id={step.drawing} /></div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Scene>
  );
}
