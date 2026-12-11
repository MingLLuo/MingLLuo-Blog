import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST_DESCRIPTION_PLACEHOLDER, PROJECT_SUMMARY_PLACEHOLDER } from './new-post.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const today = date => date.toISOString().slice(0, 10);

/**
 * Edits only the front-matter lines it needs, so comments and formatting stay as written.
 * - publish a draft:  draft -> false, and (posts) publishedAt -> today unless keepDate
 * - --update an already published post: set updatedAt -> today
 * @param {{ slug: string, kind?: 'post'|'project', update?: boolean, keepDate?: boolean, date?: Date, directory?: string }} options
 */
export async function publishEntry({ slug, kind = 'post', update = false, keepDate = false, date = new Date(), directory }) {
  const base = directory ?? join(root, 'src/content', kind === 'post' ? 'posts' : 'projects');
  const path = join(base, slug + '.md');
  if (!resolve(path).startsWith(resolve(base) + '/')) throw new Error('Slug must stay inside the content folder.');
  let source;
  try { source = await readFile(path, 'utf8'); } catch { throw new Error(`No ${kind} found at ${path}`); }
  const match = source.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error('Missing front matter.');
  let front = match[1];
  const has = (key, value) => new RegExp(`^${key}:\\s*${value}\\s*$`, 'm').test(front);
  const set = (key, value) => {
    const line = new RegExp(`^${key}:.*$`, 'm');
    front = line.test(front) ? front.replace(line, `${key}: ${value}`) : `${front}\n${key}: ${value}`;
  };

  if (update) {
    if (has('draft', 'true')) throw new Error('This is still a draft; publish it first (without --update).');
    if (kind !== 'post') throw new Error('--update only applies to posts.');
    set('updatedAt', `"${today(date)}"`);
  } else {
    if (!has('draft', 'true')) throw new Error('Already published. Use --update to record a revision date.');
    const placeholder = kind === 'post' ? POST_DESCRIPTION_PLACEHOLDER : PROJECT_SUMMARY_PLACEHOLDER;
    if (front.includes(placeholder)) {
      throw new Error(`Replace the placeholder ${kind === 'post' ? 'description' : 'summary'} before publishing.`);
    }
    set('draft', 'false');
    if (kind === 'post' && !keepDate) set('publishedAt', `"${today(date)}"`);
  }
  await writeFile(path, source.replace(match[1], () => front));
  return path;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        project: { type: 'boolean' },
        update: { type: 'boolean' },
        'keep-date': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    if (values.help || positionals.length !== 1) {
      console.log('Usage: pnpm publish:post <slug> [--keep-date]   draft -> published, publishedAt = today');
      console.log('       pnpm publish:post <slug> --update        record a revision (updatedAt = today)');
      console.log('       pnpm publish:project <slug>');
      if (!values.help) process.exitCode = 1;
    } else {
      const path = await publishEntry({
        slug: positionals[0], kind: values.project ? 'project' : 'post',
        update: values.update, keepDate: values['keep-date'],
      });
      console.log((values.update ? 'Updated: ' : 'Published: ') + path);
      console.log('Run pnpm verify, then commit and push to deploy.');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
