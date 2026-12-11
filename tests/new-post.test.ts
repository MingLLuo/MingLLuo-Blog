import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { parse } from 'yaml';
import { createPost } from '../scripts/new-post.mjs';

let directory: string;
beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), 'blog-new-post-')); });
afterEach(async () => { await rm(directory, { recursive: true, force: true }); });

test('creates a nested unpublished draft with valid quoted YAML and a UTC date', async () => {
  const title = '笔记: "A & B"';
  const path = await createPost({ directory, slug: 'crypto/my-note', title, lang: 'zh-CN', date: new Date('2026-10-23T23:30:00-02:00') });
  const source = await readFile(path, 'utf8');
  const metadata = parse(source.split('---')[1]);
  expect(metadata).toMatchObject({ title, publishedAt: '2026-10-24', lang: 'zh-CN', draft: true, featured: false });
  expect(path).toBe(join(directory, 'crypto/my-note.md'));
});

test('refuses to overwrite an existing article', async () => {
  const path = await createPost({ directory, slug: 'my-note', title: 'Original' });
  const original = await readFile(path, 'utf8');
  await expect(createPost({ directory, slug: 'my-note', title: 'Replacement' })).rejects.toMatchObject({ code: 'EEXIST' });
  expect(await readFile(path, 'utf8')).toBe(original);
});

test.each(['../outside', '/absolute', 'a/../../outside', 'unsafe.md', 'two words'])('rejects an invalid or escaping slug: %s', async (slug) => {
  await expect(createPost({ directory, slug })).rejects.toThrow('lowercase slug');
});

test('rejects unsupported languages before creating a file', async () => {
  await expect(createPost({ directory, slug: 'my-note', lang: 'fr' })).rejects.toThrow('Language');
});

test('creates a project draft at the end of the list with tech tags', async () => {
  const { createProject } = await import('../scripts/new-post.mjs');
  await writeFile(join(directory, 'existing.md'), '---\ntitle: A\norder: 4\n---\n');
  const path = await createProject({ directory, slug: 'my-tool', title: 'My tool', tech: ['Rust'], date: new Date('2026-12-12') });
  const metadata = parse((await readFile(path, 'utf8')).split('---')[1]);
  expect(metadata).toMatchObject({ title: 'My tool', period: '2026', order: 5, draft: true, tech: ['Rust'], links: [] });
});

test('post tags passed on the command line are written as a YAML list', async () => {
  const path = await createPost({ directory, slug: 'tagged', tags: ['Python', 'C'] });
  expect(parse((await readFile(path, 'utf8')).split('---')[1]).tags).toEqual(['Python', 'C']);
});
