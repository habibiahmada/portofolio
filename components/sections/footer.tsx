"use client";

import Link from "next/link";
import { PageShell } from "@/components/ui/page-shell";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Work", href: "/projects" },
  { label: "Blog", href: "/blog" },
  { label: "Services", href: "/services" },
];

function GithubIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function LinkedinIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function InstagramIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

function EmailIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 12.713l11.985-9.713H.015L12 12.713zm0 2.574L.015 5.001v13.998h23.97V5.001L12 15.287z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    icon: GithubIcon,
    label: "GitHub",
    href: "https://github.com/habibiahmada",
  },
  {
    icon: LinkedinIcon,
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/habibiahmada",
  },
  {
    icon: InstagramIcon,
    label: "Instagram",
    href: "https://instagram.com/habibiahmad.a",
  },
  { icon: EmailIcon, label: "Email", href: "mailto:contact@habibiahmada.dev" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      aria-label="Site footer"
      className="w-full bg-transparent border-t border-black/5 dark:border-white/5 mt-12"
    >
      <PageShell wide className="py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        {/* Brand Column */}
        <div className="md:col-span-5 space-y-4">
          <p className="text-lg font-bold tracking-tight text-foreground">
            habibiahmada<span className="text-brand">.</span>
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-sm font-medium">
            Frontend-leaning full-stack developer. I ship web products end to end,
            from UI systems to APIs, with a bias for clarity and measurable
            performance.
          </p>
        </div>

        {/* Navigation Column */}
        <nav aria-label="Footer navigation" className="md:col-span-3 space-y-4">
          <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground">
            Navigation
          </p>
          <ul role="list">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 min-w-11 items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors duration-250"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Social Column */}
        <div className="md:col-span-4 space-y-4">
          <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground">
            Social Profiles
          </p>
          <div className="flex flex-wrap gap-2.5">
            {SOCIAL_LINKS.map(({ icon: Icon, label, href }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                {...(href.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full border border-black/10 dark:border-white/10 hover:border-brand hover:text-brand text-muted-foreground transition-all duration-300 hover:scale-105"
              >
                <Icon size={14} />
              </a>
            ))}
          </div>
        </div>
        </div>
      </PageShell>

      {/* Bottom Bar */}
      <div className="border-t border-black/5 dark:border-white/5 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col sm:flex-row gap-4 items-center justify-center text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
          <p>&copy; {year} Habibi Ahmad Aziz. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
