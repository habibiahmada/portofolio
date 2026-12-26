import { getCaseStudySlugByProjectId } from "@/lib/data/case-studies";
import type { OpenSourceProject } from "@/lib/data/open-source";
import { getProjectTaxonomy } from "@/lib/data/project-taxonomy";
import { hasPublicProjectUrl } from "@/lib/projects";
import type { CompanyRow, ProjectRow } from "@/lib/supabase/types";

/** Short copy for the home page. Every fact here is also on the project, About, or press pages. */

export type HomeProject = {
  id: string;
  slug: string | null;
  name: string;
  result: string | null;
  story: string;
  role: string | null;
  image: string;
  liveUrl: string | null;
};

export type HomeTool = {
  id: string;
  name: string;
  kind: string;
  text: string;
  facts: string;
  image: string;
  repoUrl: string;
  site: { url: string; label: string } | null;
  install: string | null;
};

export type HomeTeam = { id: string; name: string; logo: string };

export type DrawingId =
  | "code" | "tracks" | "classroom" | "clients" | "seat" | "scope" | "slice" | "harden" | "measure";

export type Chapter = { year: string; when: string; title: string; text: string; drawing: DrawingId };
export type Step = { title: string; text: string; drawing: DrawingId };

const PROJECT_COPY: Record<string, Pick<HomeProject, "name" | "story"> & { result: string; role: string }> = {
  miru: {
    name: "MIRU",
    result: "Web admin and mobile app on one API",
    role: "Web Developer, Webekspres team, 2026",
    story:
      "Waste-bank deposits, pickups, and balances broke down in spreadsheets. I built the web admin on the same API as the residents' app, so every transaction stays in sync.",
  },
  "hk-gold-vip": {
    name: "HK GOLD VIP",
    result: "Member app, back office, and API in production",
    role: "Web Developer, Webekspres team, 2026",
    story:
      "A gold jeweller wanted members to see points, tier, and rewards without asking a cashier. I built across the Flutter app, the Laravel back office, and the API between them.",
  },
  "e-vote": {
    name: "E-Vote",
    result: "Live at SMKN 1 Karawang",
    role: "Full-stack developer, 2025",
    story:
      "Student council elections ran on paper ballots and manual tallies. Now students vote on campus devices and results are ready when voting closes.",
  },
  jepangku: {
    name: "JepangKu",
    result: "News and LMS live, Work in staging",
    role: "Web Developer, Webekspres team, 2026",
    story:
      "News, language courses, and jobs for people headed to Japan, on one account. I worked across all four apps, most of all the LMS and Work.",
  },
  "culture-connect": {
    name: "CultureConnect",
    result: "Coding Camp, Top 15 capstone",
    role: "Full-stack, capstone team, 2025",
    story:
      "Travelers get generic itineraries that ignore local culture. We built recommendations for personal cultural experiences that support local communities.",
  },
  agrify: {
    name: "Smartfarm AI",
    result: "Intel AI Festival, Indonesia award (Agrify)",
    role: "Frontend and ML integration, team of 3, 2025",
    story:
      "Smallholder farmers rarely get local advice they can act on. I built the web UI and ML integration that turn model output into practical advice.",
  },
};

const TOOL_COPY: Record<string, { text: string; facts: string; siteLabel?: string }> = {
  wrapyourgit: {
    text: "Your GitHub year played back as a short animated story with its own soundtrack.",
    facts: "9 chapters. Read-only GitHub sign-in.",
    siteLabel: "Open the app",
  },
  "autumnnote-plus": {
    text: "A rich-text editor in plain JavaScript. A fork of Autumn Note 3.1.0.",
    facts: "0 runtime dependencies. React and Vue wrappers.",
  },
  "portofolio-terminal": {
    text: "This portfolio as a terminal app, written in Go with Bubble Tea.",
    facts: "5 platform builds. Live portfolio sync.",
  },
  "emoji-picker": {
    text: "Press Win+. and the emoji lands in the window you were typing in.",
    facts: "~225 KB binary. 1,914 emoji.",
  },
};

/** Full names for the short company names stored in Supabase, in the order they are shown. */
const TEAM_NAMES: Record<string, string> = {
  Neskar: "SMKN 1 Karawang",
  Webekspres: "Webekspres",
  Sagasitas: "Yayasan Sagasitas Indonesia",
  Smartplus: "Smartplus Indonesia",
  PPLG: "PPLG, software and game development",
};

export const CHAPTERS: Chapter[] = [
  {
    year: "2023",
    when: "to 2026",
    drawing: "code",
    title: "I learned to build software.",
    text: "Programming, systems, and networking at SMKN 1 Karawang. I built E-Vote there, and the school used it for its student council election.",
  },
  {
    year: "2025",
    when: "January to May",
    drawing: "tracks",
    title: "I trained and interned at the same time.",
    text: "Coding Camp and an internship at CV SmartPlus ran side by side. CultureConnect, our capstone, finished in the Top 15.",
  },
  {
    year: "2025",
    when: "June to August",
    drawing: "classroom",
    title: "I stood in front of the class.",
    text: "With Yayasan Sagasitas Indonesia I taught cloud computing and generative AI in schools, using labs I built on AWS PartyRock.",
  },
  {
    year: "2026",
    when: "May to November",
    drawing: "clients",
    title: "I shipped for real clients.",
    text: "28 client projects with the Webekspres team, including MIRU, HK GOLD VIP, and JepangKu. I also built the team's shared CI/CD platform.",
  },
  {
    year: "Now",
    when: "Open to work",
    drawing: "seat",
    title: "I am looking for a full-time team.",
    text: "Bring me the part that has to keep standing after launch.",
  },
];

export const STEPS: Step[] = [
  {
    drawing: "scope",
    title: "Scope the real job.",
    text: "I write down the user, the constraint, and the non-goals before opening an editor.",
  },
  {
    drawing: "slice",
    title: "Ship a thin vertical slice.",
    text: "One path that works end to end (auth, data, UI) beats a polished shell.",
  },
  {
    drawing: "harden",
    title: "Harden what users can break.",
    text: "Validation at trust boundaries, fail-closed writes, and error states you can explain to a non-engineer.",
  },
  {
    drawing: "measure",
    title: "Measure, then decorate.",
    text: "Motion and polish come after the page is readable and fast enough on a mid-range phone.",
  },
];

export const PRESS = {
  story: {
    title: "Dicoding told my story",
    text: "From zero tech background to shipping under real deadlines.",
    url: "https://www.dicoding.com/blog/lulus-coding-camp-bentuk-keyakinan-habibi-untuk-melangkah-di-dunia-teknologi/",
    label: "Read the story",
  },
  award: {
    title: "Intel picked Agrify for Indonesia",
    text: "Country award, AI Global Impact Festival 2025. Built by a team of three.",
    url: "https://www.intel.com/content/www/us/en/corporate/artificial-intelligence/winner2025.html",
    label: "See the winners list",
  },
};

export function homeProjects(rows: ProjectRow[]): HomeProject[] {
  return rows.map((row) => {
    const slug = getCaseStudySlugByProjectId(row.id) ?? getProjectTaxonomy(row.id)?.slug ?? null;
    const copy = slug ? PROJECT_COPY[slug] : undefined;
    return {
      id: row.id,
      slug,
      name: copy?.name ?? row.title_en.split(":")[0].trim(),
      result: copy?.result ?? null,
      story: copy?.story ?? row.description_en,
      role: copy?.role ?? null,
      image: row.image,
      liveUrl: hasPublicProjectUrl(row.live_url) ? row.live_url : null,
    };
  });
}

export function homeTools(list: OpenSourceProject[]): HomeTool[] {
  return list.map((tool) => {
    const copy = TOOL_COPY[tool.id];
    return {
      id: tool.id,
      name: tool.name,
      kind: tool.kind,
      text: copy?.text ?? tool.description,
      facts: copy?.facts ?? `${tool.facts.join(". ")}.`,
      image: tool.image,
      repoUrl: tool.repoUrl,
      site: tool.siteUrl ? { url: tool.siteUrl, label: copy?.siteLabel ?? tool.siteLabel ?? "Website" } : null,
      install: tool.install ?? null,
    };
  });
}

export const teamName = (companyName: string) => TEAM_NAMES[companyName] ?? companyName;

/** Known companies in the order above, new ones after them. */
export function homeTeams(rows: CompanyRow[]): HomeTeam[] {
  const order = Object.keys(TEAM_NAMES);
  const place = (row: CompanyRow) => (order.includes(row.name) ? order.indexOf(row.name) : order.length);
  return [...rows].sort((a, b) => place(a) - place(b)).map((row) => ({ id: row.id, name: teamName(row.name), logo: row.logo }));
}
