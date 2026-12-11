import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { parse } from 'yaml';
import { createPost, createProject } from '../scripts/new-post.mjs';
import { publishEntry } from '../scripts/publish.mjs';

let directory: string;
beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), 'blog-publish-')); });
afterEach(async () => { await rm(directory, { recursive: true, force: true }); });
const front = async (path: string) => parse((await readFile(path, 'utf8')).split('---')[1]);
const describeIt = async (path: string) => writeFile(path, (await readFile(path, 'utf8')).replace(/^description: .*$/m, 'description: "Real summary."'));

test('refuses to publish while the placeholder description is still there', async () => {
  await createPost({ directory, slug: 'note' });
  await expect(publishEntry({ directory, slug: 'note' })).rejects.toThrow('placeholder');
  expect(await front(join(directory, 'note.md'))).toMatchObject({ draft: true });
});

test('publishes a draft with today as publishedAt and keeps the body untouched', async () => {
  const path = await createPost({ directory, slug: 'note', date: new Date('2026-01-01') });
  await describeIt(path);
  await writeFile(path, (await readFile(path, 'utf8')) + 'Body with draft: true inside.\n');
  await publishEntry({ directory, slug: 'note', date: new Date('2026-12-12') });
  expect(await front(path)).toMatchObject({ draft: false, publishedAt: '2026-12-12', description: 'Real summary.' });
  expect(await readFile(path, 'utf8')).toContain('Body with draft: true inside.');
  await expect(publishEntry({ directory, slug: 'note' })).rejects.toThrow('Already published');
});

test('--keep-date leaves publishedAt alone; --update records a revision date', async () => {
  const path = await createPost({ directory, slug: 'note', date: new Date('2026-01-01') });
  await describeIt(path);
  await publishEntry({ directory, slug: 'note', keepDate: true });
  expect(await front(path)).toMatchObject({ publishedAt: '2026-01-01', draft: false });
  await publishEntry({ directory, slug: 'note', update: true, date: new Date('2026-12-12') });
  expect(await front(path)).toMatchObject({ publishedAt: '2026-01-01', updatedAt: '2026-12-12' });
});

test('publishes a project once its summary is written', async () => {
  const path = await createProject({ directory, slug: 'tool' });
  await expect(publishEntry({ directory, slug: 'tool', kind: 'project' })).rejects.toThrow('summary');
  await writeFile(path, (await readFile(path, 'utf8')).replace(/^summary: .*$/m, 'summary: "Does one thing well."'));
  await publishEntry({ directory, slug: 'tool', kind: 'project' });
  expect(await front(path)).toMatchObject({ draft: false, summary: 'Does one thing well.' });
});

test('rejects slugs that escape the content folder or do not exist', async () => {
  await expect(publishEntry({ directory, slug: '../outside' })).rejects.toThrow('inside the content folder');
  await expect(publishEntry({ directory, slug: 'missing' })).rejects.toThrow('No post found');
});
