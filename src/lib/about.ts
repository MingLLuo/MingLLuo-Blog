import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const optionalText = text.optional();
const date = z.union([text, z.number()]).optional();
const links = z.array(z.object({ label: optionalText, href: z.url() }).strict()).optional();
const activity = z.object({
  title: optionalText,
  subtitle: optionalText,
  date,
  description: optionalText,
  highlights: z.array(text).optional(),
  links,
}).strict();

/** Only the education, research, and activity fields rendered on the homepage. */
export const aboutDataSchema = z.object({
  education: z.array(z.object({
    degree: optionalText, institution: optionalText, year: date,
  }).strict()).optional(),
  experience: z.array(z.object({
    role: optionalText, organization: optionalText, period: optionalText,
    bullets: z.array(text).optional(),
  }).strict()).optional(),
  sections: z.array(z.object({
    title: optionalText,
    items: z.array(z.union([text, activity])).optional(),
  }).strict()).optional(),
}).strict();
