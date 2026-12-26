"use client";

import { ControlIcon, type IconName } from "@/components/ui/control-icon";
import { homeStore, useHome } from "@/lib/home/store";

function RailButton({ icon, label, disabled, onClick }: { icon: IconName; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}>
      <ControlIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

/** Round buttons at the right edge. At 820px and below the same controls sit in the menu. */
export function Rail() {
  const home = useHome();
  if (!home.active || home.forced) return null;
  return (
    <div className="rail" role="group" aria-label="Page controls">
      {home.motion && (
        <>
          <RailButton icon="next" label="Next section" disabled={home.isLast} onClick={() => homeStore.handlers?.next()} />
          <RailButton
            icon={home.calm ? "play" : "pause"}
            label={home.calm ? "Play motion" : "Pause motion"}
            onClick={() => homeStore.handlers?.toggleCalm()}
          />
        </>
      )}
      <RailButton
        icon={home.plain ? "bands" : "list"}
        label={home.plain ? "Turn animation on" : "Show as a plain page"}
        onClick={() => homeStore.handlers?.togglePlain()}
      />
    </div>
  );
}
