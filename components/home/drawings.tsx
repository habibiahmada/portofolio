import { createElement as h, type ReactElement } from "react";
import type { DrawingId } from "@/lib/data/home";

/*
 * Line drawings for "How I got here" and "How I work": ink outlines, one red thing per picture.
 * pathLength 1 lets the engine draw a stroke from 0 to 1. data-in is where a part starts before
 * it slides home. Classes: r red stroke, f red fill, k ink fill, g grey stroke, pop appears near the end.
 */
const line = (d: string, c?: string) => h("path", { className: c, d, pathLength: 1 });
const rect = (x: number, y: number, width: number, height: number, rx = 4, c?: string) =>
  h("rect", { className: c, x, y, width, height, rx, pathLength: 1 });
const dot = (cx: number, cy: number, r: number, c?: string) => h("circle", { className: c, cx, cy, r, pathLength: 1 });
const fill = (d: string, c = "f") => h("path", { className: c, d });
const block = (x: number, y: number, width: number, height: number, rx: number) =>
  h("rect", { className: "f pop", x, y, width, height, rx });
const word = (x: number, y: number, text: string, textAnchor = "start") => h("text", { x, y, textAnchor }, text);
const from = (dx: number, dy: number, ...parts: ReactElement[]) => h("g", { "data-in": `${dx} ${dy}` }, ...parts);
/** left: empty space beside the drawing, cut off so it lines up with the text under it. */
const picture = (left: number, ...parts: ReactElement[]) =>
  h("svg", { className: "art", viewBox: `${left} 0 480 300`, "aria-hidden": true }, ...parts);

const DRAWINGS: Record<DrawingId, ReactElement> = {
  // Code on the left, the page it becomes on the right. The red line writes the red button.
  code: picture(0,
    rect(84, 26, 312, 196, 16), line("M62 222H418L438 250A9 9 0 0 1 430 264H50A9 9 0 0 1 42 250Z"),
    line("M212 238H268", "wide"), line("M240 44V204", "g"),
    line("M106 60H150", "wide"), line("M122 84H206M122 108H184", "g wide"), line("M138 132H214", "r wide"),
    line("M122 156H172", "g wide"), line("M106 180H140", "wide"),
    from(24, 0, line("M264 60H330", "wide"), rect(264, 78, 108, 62, 8), line("M276 130L304 102L322 118L336 106L360 130"), line("M264 158H352", "g")),
    block(264, 174, 62, 24, 12)),

  // Five months, two tracks at once, one finish.
  tracks: picture(0,
    line("M36 90H250C326 90 316 150 392 150"), line("M36 210H250C326 210 316 150 392 150"),
    ...[56, 100, 144, 188, 232].map((x) => line(`M${x} 82V98M${x} 202V218`)),
    word(36, 64, "Coding Camp"), word(36, 248, "Internship"),
    from(-196, 0, dot(250, 90, 12, "f")), from(-196, 0, dot(250, 210, 12, "f")),
    line("M400 196V72", "wide"), fill("M400 72L456 92L400 112Z", "f pop"), word(400, 224, "Top 15", "middle")),

  // A board with a cloud on it, and the class looking up.
  classroom: picture(0,
    rect(96, 22, 240, 146), line("M176 128a27 27 0 0 1 3-54a38 38 0 0 1 72-8a31 31 0 0 1 9 62Z", "r wide"),
    dot(392, 74, 19), line("M362 168V136a30 30 0 0 1 60 0V168M366 126L322 104"),
    ...[72, 156, 240, 324, 408].flatMap((x) => [dot(x, 230, 19, "k"), line(`M${x - 34} 292a34 34 0 0 1 68 0`)])),

  // 28 client projects. The three in red are the ones named in the text.
  clients: picture(0, ...Array.from({ length: 28 }, (_, i) => {
    const x = 29 + (i % 7) * 62, y = 40 + Math.floor(i / 7) * 58;
    return line(`M${x} ${y}h50v44h-50ZM${x} ${y + 12}h50`, [3, 12, 22].includes(i) ? "f cut" : undefined);
  })),

  // A table seen from above, everyone seated, one chair still free.
  seat: picture(0,
    rect(128, 94, 224, 112, 26),
    ...[[176, 58], [240, 58], [304, 58], [90, 150], [390, 150], [176, 242], [240, 242]].map(([x, y]) => dot(x, y, 20, "k")),
    ...[[158, 104], [222, 104], [286, 104], [158, 172], [222, 172]].map(([x, y]) => rect(x, y, 36, 24, 3)),
    from(56, 40, dot(304, 242, 20, "f")), line("M330 262L356 280", "r")),

  // The brief: most wishes crossed out, one circled.
  scope: picture(116,
    rect(118, 16, 220, 268), line("M142 48H236", "wide"),
    ...[92, 140, 188, 236].flatMap((y) => [
      rect(142, y - 9, 18, 18, 2),
      line(`M176 ${y}H${y === 140 ? 292 : 300 - (y % 7) * 6}`, y === 140 ? "wide" : "g"),
    ]),
    ...[92, 188, 236].map((y) => line(`M168 ${y + 7}L312 ${y - 8}`)),
    line("M306 116C230 104 128 112 124 142C122 172 250 172 312 160C348 150 332 118 268 112", "r wide"),
    from(70, -50, line("M344 128L420 52L436 68L360 144L338 150ZM408 64L424 80"))),

  // A layer cake. The pale loaf is the whole product, the red slice is what ships first: thin, but every layer is in it.
  slice: picture(92,
    line("M96 88L158 40H338L276 88Z", "sheet g"), line("M276 88L338 40V214L276 262Z", "sheet g"), line("M276 146L338 98M276 204L338 156", "g"),
    line("M96 88H276V262H96Z", "sheet g"), line("M96 146H276M96 204H276", "g"),
    word(186, 123, "UI", "middle"), word(186, 181, "API", "middle"), word(186, 239, "Data", "middle"),
    from(-62, 0,
      fill("M346 88L408 40H436L374 88Z"), fill("M374 88L436 40V214L374 262Z"), fill("M346 88H374V262H346Z"),
      fill("M346 88H374L436 40M374 88V262M346 146H374L436 98M346 204H374L436 156", "seam"))),

  // Broken input bounces off the wall. The good one goes through.
  harden: picture(34,
    rect(214, 14, 52, 98, 2), rect(214, 188, 52, 98, 2),
    line("M214 46H266M214 80H266M240 14V46M228 46V80M252 46V80M240 80V112M214 220H266M214 254H266M240 188V220M228 220V254M252 220V254M240 254V286"),
    from(110, 0, line("M62 38L98 74M98 38L62 74", "wide")), line("M204 64C176 40 146 40 118 54M130 40L116 55L136 61", "g"),
    from(110, 0, line("M60 262L82 222L104 262Z", "wide")), line("M204 236C176 212 148 220 122 240M130 224L120 242L140 244", "g"),
    line("M36 150H196M284 150H330", "g"), from(-330, 0, dot(376, 150, 26, "f"), line("M364 151L373 160L389 141", "white")),
    line("M330 104H432V196H330")),

  // The stopwatch first, the finish last.
  measure: picture(52,
    dot(126, 166, 72, "wide"), line("M126 94V74M108 70H144M180 108L194 94", "wide"),
    line("M126 106V116M186 166H176M126 226V216M66 166H76"), line("M126 166L160 132", "r wide"), dot(126, 166, 5, "k"),
    rect(286, 18, 138, 264, 20), line("M338 34H372", "wide"), line("M306 66H386M306 82H362"),
    rect(306, 102, 98, 74, 4), block(306, 102, 98, 74, 4),
    line("M306 196H404M306 210H392M306 224H400", "g"), block(306, 242, 58, 20, 4)),
};

/** Decorative: the text beside it says the same thing. */
export const Drawing = ({ id }: { id: DrawingId }) => DRAWINGS[id];
