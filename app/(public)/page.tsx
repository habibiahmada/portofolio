import type { Metadata } from 'next'
import { HeroSection } from '@/components/sections/hero'
import { Projects } from '@/components/sections/projects'
import { Companies } from '@/components/sections/companies'
import { HomeBelowFold } from '@/components/sections/home-below-fold'
import { Press } from '@/components/sections/press'
import { OpenSource } from '@/components/sections/open-source'
import { Process } from '@/components/sections/process'
import { CertificationBadge } from '@/components/sections/certification-badge'
import { getCompanies } from '@/lib/data/companies'
import {
  FEATURED_PROJECT_IDS,
  getFeaturedProjects,
} from '@/lib/data/projects'
import { pageMetadata, SITE_COPY } from '@/lib/site-metadata'
import { Analytics } from '@vercel/analytics/react'
import { PageTransition } from '@/components/page-transition'

const base = pageMetadata({
  title: SITE_COPY.defaultTitle,
  description: SITE_COPY.homeDescription,
  path: '',
  absoluteTitle: true,
  keywords: [
    'Habibi Ahmad Aziz portfolio',
    'open to freelance',
    'full-time web developer',
  ],
})

export const metadata: Metadata = {
  ...base,
  openGraph: { ...base.openGraph, title: SITE_COPY.defaultTitle },
  twitter: { ...base.twitter, title: SITE_COPY.defaultTitle },
}

export default async function Home() {
  const [companies, featuredProjects] = await Promise.all([
    getCompanies(),
    getFeaturedProjects([...FEATURED_PROJECT_IDS]),
  ])

  return (
    <PageTransition>
    <main className="w-full overflow-x-hidden">
      <Analytics />
      <HeroSection />
      <Companies initialData={companies} />
      <Projects initialData={featuredProjects} />
      <OpenSource />
      <HomeBelowFold
        beforeCta={
          <>
            <Press />
            <Process />
            <CertificationBadge />
          </>
        }
      />
    </main>
    </PageTransition>
  )
}
