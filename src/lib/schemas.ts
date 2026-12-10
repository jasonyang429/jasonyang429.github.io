import { z } from 'astro/zod';

export const linkSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
  /** Optional icon for contact links (see src/components/Icon.astro). */
  icon: z.enum(['scholar', 'github', 'linkedin']).optional(),
});

export const publicationSchema = z
  .object({
    title: z.string().min(1),
    url: z.url(),
    year: z.number().int().min(2000).max(2100),
    venue: z.string().min(1),
    authors: z.array(z.string().min(1)).min(1),
    equal_contribution: z.array(z.string().min(1)).default([]),
    links: z.array(linkSchema).default([]),
  })
  .refine((pub) => pub.equal_contribution.every((name) => pub.authors.includes(name)), {
    message: 'every equal_contribution name must also appear in authors',
    path: ['equal_contribution'],
  });

export const publicationsSchema = z.array(publicationSchema);

export const periodSchema = z.object({
  title: z.string().min(1),
  org: z.string().min(1),
  location: z.string().min(1).optional(),
  start: z.string().min(1),
  end: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});

export const profileSchema = z.object({
  name: z.string().min(1),
  display_name: z.string().min(1),
  /** One line under the name, e.g. current roles. */
  tagline: z.string().min(1),
  description: z.string().min(1),
  /** Shown as an Email link; the built page holds it only in encoded form. */
  email: z.email().optional(),
  links: z.array(linkSchema).min(1),
  experience: z.array(periodSchema),
  education: z.array(periodSchema),
});

export type Link = z.infer<typeof linkSchema>;
export type Publication = z.infer<typeof publicationSchema>;
export type Period = z.infer<typeof periodSchema>;
export type Profile = z.infer<typeof profileSchema>;
