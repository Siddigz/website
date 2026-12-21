/*
 * Schemas for everything under src/content/. Kept free of `astro:content`
 * imports so unit tests can load this file directly.
 */
import { z } from 'astro/zod';

import { CATEGORIES } from './categories';

export { CATEGORIES, CATEGORY_LABELS, type Category } from './categories';

const OWNER_REPO_PREFIX = 'https://github.com/Siddigz/';

/**
 * A demo's address on this site. The host forwards these addresses to the demos project
 * (see the rewrites in vercel.json), so no page for them is built here.
 */
const demoPath = z.string().regex(/^\/projects\/[a-z0-9-]+(\/reports\/[a-z0-9-]+)?$/, 'Use /projects/<slug> or /projects/<slug>/reports/<name>');

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');
const ownerRepo = z
  .url()
  .refine((url) => url.startsWith(OWNER_REPO_PREFIX), `Must start with ${OWNER_REPO_PREFIX}`);

/** `image` is Astro's image helper; tests pass a stand-in. Generic so the image type reaches components. */
export function projectSchema<Image extends z.ZodType>(image: () => Image) {
  return z
    .object({
      title: z.string().min(1),
      /** Same sentence the GitHub profile README uses. */
      oneLiner: z.string().min(1),
      category: z.enum(CATEGORIES),
      stack: z.array(z.string().min(1)).min(1),
      /** Only used to order the list. A project with no date goes last. */
      date: yearMonth.optional(),
      /** A compact project may have no repository; a featured one must. */
      links: z
        .object({
          repo: ownerRepo.optional(),
          extraRepos: z.array(ownerRepo).optional(),
          live: z.url().optional(),
          video: z.url().optional(),
          /** A version of the project that runs in the browser. */
          demo: demoPath.optional(),
          /** A public post about the project, such as the announcement of an award. */
          post: z.url().optional(),
        })
        .default({}),
      /** Order among featured projects. Present means a large card and a page. */
      featured: z.number().int().positive().optional(),
      /** Order among the other projects, strongest first. Any without one follow, newest first. */
      order: z.number().int().positive().optional(),
      result: z.string().min(1).optional(),
      award: z.object({ name: z.string().min(1), event: z.string().min(1) }).optional(),
      cover: image().optional(),
      coverAlt: z.string().min(1).optional(),
      /** 'cover' crops to fill its box (photos). 'contain' shows the whole image (charts, screenshots, diagrams). */
      coverFit: z.enum(['cover', 'contain']).default('cover'),
      /** Which part of a cropped cover to keep. */
      coverPosition: z.enum(['left top', 'top', 'center', 'bottom']).default('left top'),
      /**
       * Which part of the cover the link preview picture keeps, for a screenshot whose
       * heading sits in one corner. Left out, the most eye-catching part is kept (best for photos).
       */
      previewPosition: z.enum(['left top', 'top', 'center', 'bottom']).optional(),
      /** Interactive reports, listed on the project's page. Only a featured project has a page. */
      reports: z
        .object({
          lead: z.string().min(1),
          items: z.array(z.object({ title: z.string().min(1), summary: z.string().min(1), href: demoPath })).min(1),
        })
        .optional(),
      gallery: z.array(z.object({ src: image(), alt: z.string().min(1) })).optional(),
    })
    .superRefine((project, context) => {
      const require = (field: 'result' | 'cover' | 'coverAlt', reason: string) => {
        if (project[field] === undefined) {
          context.addIssue({ code: 'custom', path: [field], message: reason });
        }
      };
      if (project.featured !== undefined) {
        require('result', 'A featured project needs a result line');
        require('cover', 'A featured project needs a cover image');
        if (project.links.repo === undefined) {
          context.addIssue({ code: 'custom', path: ['links', 'repo'], message: 'A featured project needs a repository' });
        }
      }
      if (project.reports !== undefined && project.featured === undefined) {
        context.addIssue({ code: 'custom', path: ['reports'], message: 'Only a featured project has a page to list reports on' });
      }
      if (project.cover !== undefined) {
        require('coverAlt', 'A cover image needs alt text');
      }
    });
}

/** Strict on purpose: a role has no description field. */
export const experienceSchema = z.strictObject({
  id: z.string().optional(),
  organisation: z.string().min(1),
  title: z.string().min(1),
  team: z.string().min(1),
  start: yearMonth,
  /** Absent means the role is current. */
  end: yearMonth.optional(),
  logo: z.enum(['ciena', 'carleton']).optional(),
  order: z.number(),
});

export const proofSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  /** One line, or several lines shown under each other. */
  detail: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  link: z.url().optional(),
  order: z.number(),
});

/** An explainer page. Its interactive part is the component named for its file in src/components/explainers/. */
export const explainerSchema = z.object({
  title: z.string().min(1),
  /** One sentence. Also the page's description and the text on its home page card. */
  summary: z.string().min(1),
  /** Lower comes first. */
  order: z.number().int(),
});

export const skillsSchema = z.object({
  id: z.string().optional(),
  items: z.array(z.string().min(1)).min(1),
});

export const siteSchema = z.object({
  id: z.string().optional(),
  url: z.url(),
  name: z.object({
    first: z.string().min(1),
    last: z.string().min(1),
  }),
  pitch: z.string().min(1),
  lookingFor: z.object({ enabled: z.boolean(), text: z.string().min(1) }),
  program: z.string().min(1),
  school: z.string().min(1),
  gpa: z.string().min(1),
  expectedGraduation: z.string().min(1),
  /** The photo at the top of the home page. Without one, a generic figure is shown. */
  photo: z.object({ src: z.string().min(1), alt: z.string().min(1) }).optional(),
  links: z.object({ github: z.url(), linkedin: z.url() }),
  /** This site's own repository. */
  repository: ownerRepo,
  /** The sentence in the Contact section. */
  contactNote: z.string().min(1),
  home: z.object({ city: z.string().min(1), timeZone: z.string().min(1) }),
  /** The greeting's phrases. `times` and `sameTime` hold the places the clock times go. */
  greeting: z.object({
    neutral: z.string().min(1),
    morning: z.string().min(1),
    afternoon: z.string().min(1),
    evening: z.string().min(1),
    night: z.string().min(1),
    returning: z.string().min(1),
    times: z.string().includes('{yours}').includes('{mine}').includes('{city}'),
    sameTime: z.string().includes('{time}'),
  }),
  seenLabel: z.string().min(1),
  sections: z.object({
    proof: z.string().min(1),
    experience: z.string().min(1),
    skills: z.string().min(1),
    projects: z.string().min(1),
    moreProjects: z.string().min(1),
    activity: z.string().min(1),
    contact: z.string().min(1),
  }),
  nav: z.object({ experience: z.string().min(1), projects: z.string().min(1), about: z.string().min(1) }),
  activity: z.object({
    total: z.string().includes('{n}'),
    less: z.string().min(1),
    more: z.string().min(1),
    commits: z.string().min(1),
  }),
  explainers: z.object({ title: z.string().min(1), back: z.string().min(1), noScript: z.string().min(1) }),
  resumeLabel: z.string().min(1),
  email: z.object({
    button: z.string().min(1),
    copy: z.string().min(1),
    copied: z.string().min(1),
    failed: z.string().min(1),
    noScript: z.string().min(1),
  }),
  menu: z.object({
    open: z.string().min(1),
    title: z.string().min(1),
    search: z.string().min(1),
    empty: z.string().min(1),
    groups: z.object({
      sections: z.string().min(1),
      projects: z.string().min(1),
      explainers: z.string().min(1),
      links: z.string().min(1),
      theme: z.string().min(1),
    }),
  }),
  filter: z.object({
    all: z.string().min(1),
    label: z.string().min(1),
    status: z.string().includes('{n}').includes('{total}'),
  }),
});

export const aboutSchema = z.object({
  title: z.string().min(1),
  /** `role` ends with the year or years, after a middle dot. A `link` turns the name into a link. */
  activities: z.array(z.object({ name: z.string().min(1), role: z.string().min(1), link: z.url().optional() })),
  photos: z.array(z.object({ src: z.string().min(1), alt: z.string().min(1), caption: z.string().min(1) })),
});
