/** Icons for the navbar and the page controls, drawn in one weight. */
const PATHS = {
  next: "M12 5V19M6 13L12 19L18 13",
  pause: "M8 5V19M16 5V19",
  play: "M8 5L19 12L8 19Z",
  sun: "M12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.3 6.3M17.7 17.7L19 19M5 19L6.3 17.7M17.7 6.3L19 5",
  moon: "M20 14.5A8.5 8.5 0 1 1 9.5 4A6.8 6.8 0 0 0 20 14.5Z",
  list: "M5 6H19M5 12H19M5 18H19",
  mail: "M3 6H21V18H3ZM3 6.5L12 13.5L21 6.5",
  copy: "M9 9H20V20H9ZM15 9V4H4V15H9",
  check: "M5 12.5L10 17.5L19 7",
  cross: "M6 6L18 18M18 6L6 18",
  out: "M8 6H18V16M18 6L6 18",
  bands: "M4 6H13M10 10H20M5 14H15M9 18H19",
};
export type IconName = keyof typeof PATHS;

export function ControlIcon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
