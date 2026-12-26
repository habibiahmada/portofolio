"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatedThemeToggle } from "@/components/ui/animated-theme-toggle";
import { ControlIcon } from "@/components/ui/control-icon";
import { homeStore, useHome } from "@/lib/home/store";
import "./navigation.css";

const PAGES = [
  { label: "Work", href: "/projects" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Blog", href: "/blog" },
] as const;

/** Scenes of the home page. Plain anchors: the home's scroll engine handles them. */
const HOME_SECTIONS = [
  { label: "Open source", href: "#open-source" },
  { label: "My story", href: "#story" },
  { label: "Press", href: "#press" },
  { label: "Certificate", href: "#certified" },
  { label: "Process", href: "#process" },
] as const;

const CV_URL = "/data/cv/cv-habibi.pdf";

function closeMenu(event: React.MouseEvent<HTMLElement>) {
  if ((event.target as Element).closest("a, button")) event.currentTarget.hidePopover?.();
}

/** The ruled bar on every public page. At 820px and below its links move into the menu and the rest becomes icons. */
export function Navbar() {
  const pathname = usePathname();
  const home = useHome();
  const isHome = pathname === "/";
  const current = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;

  return (
    <>
      {isHome && <a className="skip-link" href="#hero">Skip to content</a>}

      <header role="banner" className="site-bar">
        <div className="site-bar-row">
          {isHome ? (
            <a className="site-logo" href="#hero" aria-label="habibiahmada, home">habibiahmada<span>.</span></a>
          ) : (
            <Link className="site-logo" href="/" aria-label="habibiahmada, home">habibiahmada<span>.</span></Link>
          )}

          <nav aria-label="Main navigation">
            {PAGES.map(({ label, href }) =>
              isHome && href === "/projects" ? (
                <a key={href} className="site-cell" href="#work" aria-current={home.scene === "work" || undefined}>{label}</a>
              ) : (
                <Link key={href} className="site-cell" href={href} aria-current={current(href)}>{label}</Link>
              ),
            )}
            <AnimatedThemeToggle />
            {isHome ? (
              <a className="site-contact" href="#contact"><ControlIcon name="mail" /><span>Contact</span></a>
            ) : (
              <Link className="site-contact" href="/#contact"><ControlIcon name="mail" /><span>Contact</span></Link>
            )}
            <button type="button" className="menu-button" popoverTarget="site-menu">
              <span className="burger" aria-hidden="true"><i /><i /><i /></span>
              <span className="sr-only">Menu</span>
            </button>

            <div id="site-menu" popover="auto" onClick={closeMenu}>
              <ul className="menu-pages">
                {!isHome && <li><Link href="/">Home</Link></li>}
                {PAGES.map(({ label, href }) => (
                  <li key={href}>
                    {isHome && href === "/projects"
                      ? <a href="#work">{label}</a>
                      : <Link href={href} aria-current={current(href)}>{label}</Link>}
                  </li>
                ))}
              </ul>
              {isHome && (
                <ul className="menu-sections" aria-label="On this page">
                  {HOME_SECTIONS.map(({ label, href }) => <li key={href}><a href={href}>{label}</a></li>)}
                  <li><a href={CV_URL} target="_blank" rel="noopener">CV</a></li>
                </ul>
              )}
              {home.active && !home.forced && (
                <div className="menu-tools">
                  {home.motion && (
                    <button type="button" onClick={() => homeStore.handlers?.toggleCalm()}>
                      <ControlIcon name={home.calm ? "play" : "pause"} />
                      <span className="sr-only">{home.calm ? "Play motion" : "Pause motion"}</span>
                    </button>
                  )}
                  <button type="button" onClick={() => homeStore.handlers?.togglePlain()}>
                    <ControlIcon name={home.plain ? "bands" : "list"} />
                    <span className="sr-only">{home.plain ? "Turn animation on" : "Show as a plain page"}</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
        {isHome && <div className="read-progress" aria-hidden="true"><i /></div>}
      </header>

      {!isHome && <div className="h-16" aria-hidden="true" />}
    </>
  );
}
