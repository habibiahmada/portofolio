import type { Metadata } from 'next'
import { Certified } from '@/components/home/certified'
import { Contact } from '@/components/home/contact'
import { Hero } from '@/components/home/hero'
import { HomeMotion } from '@/components/home/home-motion'
import { Press } from '@/components/home/press'
import { Process } from '@/components/home/process'
import { Story } from '@/components/home/story'
import { Teams } from '@/components/home/teams'
import { Tools } from '@/components/home/tools'
import { Work } from '@/components/home/work'
import { getCompanies } from '@/lib/data/companies'
import {
  FEATURED_PROJECT_IDS,
  getFeaturedProjects,
} from '@/lib/data/projects'
import { homeProjects, homeTeams, homeTools } from '@/lib/data/home'
import { OPEN_SOURCE_PROJECTS } from '@/lib/data/open-source'
import { buildScenes, sceneVars, type SceneId } from '@/lib/home/timeline'
import { pageMetadata, SITE_COPY } from '@/lib/site-metadata'
import { Analytics } from '@vercel/analytics/react'
import { PageTransition } from '@/components/page-transition'
import '@/components/home/home.css'
import '@/components/home/motion.css'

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
  const teams = homeTeams(companies)
  const projects = homeProjects(featuredProjects)
  const tools = homeTools(OPEN_SOURCE_PROJECTS)

  const specs = buildScenes({ companies: teams.length, projects: projects.length, tools: tools.length })
  const scene = (id: SceneId) => ({ id, vars: sceneVars(specs, specs.findIndex((s) => s.id === id)) })

  return (
    <PageTransition>
      <main data-home>
        <HomeMotion specs={specs} />
        <Analytics />
        <Hero {...scene('hero')} />
        {teams.length > 0 && <Teams {...scene('teams')} teams={teams} />}
        {projects.length > 0 && <Work {...scene('work')} projects={projects} />}
        {tools.length > 0 && <Tools {...scene('open-source')} tools={tools} />}
        <Story {...scene('story')} />
        <Press {...scene('press')} />
        <Certified {...scene('certified')} />
        <Process {...scene('process')} />
        <Contact {...scene('contact')} />
      </main>
    </PageTransition>
  )
}
