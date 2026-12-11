import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { POST_DESCRIPTION_PLACEHOLDER, PROJECT_SUMMARY_PLACEHOLDER } from '../scripts/new-post.mjs';

const text = z.string().trim().min(1);
const externalLink = z
	.object({
		label: text,
		href: z.url({
			protocol: /^https?$/,
			message: 'Resource links must use an absolute HTTP(S) URL'
		})
	})
	.strict();

const posts = defineCollection({
	loader: glob({
		pattern: '**/*.md',
		base: './src/content/posts'
	}),
	schema: ({ image }) =>
		z
			.object({
				title: text,
				description: text,
				publishedAt: z.coerce.date(),
				updatedAt: z.coerce.date().optional(),
				tags: z.array(text).default([]),
				lang: z.enum(['en', 'zh-CN']).default('en'),
				featured: z.boolean().default(false),
				heroImage: image().optional(),
				heroImageAlt: text.optional(),
				draft: z.boolean().default(false)
			})
			.superRefine((data, ctx) => {
				if (!data.draft && data.description === POST_DESCRIPTION_PLACEHOLDER) {
					ctx.addIssue({ code: 'custom', path: ['description'], message: 'Write a real description before publishing' });
				}
				if (data.heroImage && !data.heroImageAlt) {
					ctx.addIssue({
						code: 'custom',
						path: ['heroImageAlt'],
						message: 'heroImageAlt is required when heroImage is set'
					});
				}
			})
});

const projects = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
	schema: ({ image }) =>
		z
			.object({
				title: text,
				summary: text,
				period: text,
				order: z.number().int().nonnegative(),
				featured: z.boolean().default(false),
				draft: z.boolean().default(false),
				cover: image().optional(),
				coverAlt: text.optional(),
				tech: z.array(text).default([]),
				links: z.array(externalLink).default([])
			})
			.superRefine((data, ctx) => {
				if (!data.draft && data.summary === PROJECT_SUMMARY_PLACEHOLDER) {
					ctx.addIssue({ code: 'custom', path: ['summary'], message: 'Write a real summary before publishing' });
				}
				if (data.cover && !data.coverAlt) {
					ctx.addIssue({
						code: 'custom',
						path: ['coverAlt'],
						message: 'coverAlt is required when cover is set'
					});
				}
			})
});

export const collections = { posts, projects };
