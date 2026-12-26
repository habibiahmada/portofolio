import Image from "next/image";
import { AWS_BADGE_URL } from "@/components/sections/certification-badge";
import { OutLink, Scene, type SceneProps } from "./scene";

export function Certified(scene: SceneProps) {
  return (
    <Scene {...scene} labelledBy="certified-title">
      <div className="wipe iris" aria-hidden="true" />
      <div className="certified-inner">
        <div className="seal" data-tear>
          <Image src="/images/badges/aws-certified-ai-practitioner.png" width={600} height={600} alt="" sizes="320px" />
        </div>
        <div className="say">
          <h2 id="certified-title">AWS Certified AI Practitioner</h2>
          <p>Exam AIF-C01, issued 28 November 2026.</p>
          <OutLink className="btn hollow" href={AWS_BADGE_URL}>Verify on Credly</OutLink>
        </div>
      </div>
    </Scene>
  );
}
