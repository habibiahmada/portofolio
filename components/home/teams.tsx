import Image from "next/image";
import type { HomeTeam } from "@/lib/data/home";
import { Scene, type SceneProps } from "./scene";

export function Teams({ teams, ...scene }: SceneProps & { teams: HomeTeam[] }) {
  return (
    <Scene {...scene} labelledBy="teams-title">
      <div className="teams-inner">
        <h2 id="teams-title">Where I have learned and worked</h2>
        <ul className="scraps">
          {teams.map((team) => (
            <li key={team.id}>
              <Image src={team.logo} width={170} height={124} alt="" sizes="170px" />
              <span>{team.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}
