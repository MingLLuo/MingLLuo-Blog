import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// The schema refuses to publish an entry that still carries one of these placeholders.
export const POST_DESCRIPTION_PLACEHOLDER = 'Write a short summary before publishing.';
export const PROJECT_SUMMARY_PLACEHOLDER = 'Write a one-sentence summary before publishing.';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

function checkSlug(slug) {
  if (!SLUG.test(slug ?? '')) throw new Error('Use a lowercase slug, e.g. my-note or cryptography/my-note.');
}

function titleFor(slug, title) {
  return title?.trim() || slug.split('/').at(-1).replaceAll('-', ' ');
}

async function writeNew(path, source) {
  await mkdir(dirname(path), { recursive: true });
  // Never overwrite an existing entry, even if the same command is run twice.
  await writeFile(path, source, { flag: 'wx' });
  return path;
}

/** @param {{ slug: string, title?: string, lang?: string, tags?: string[], date?: Date, directory?: string }} options */
export async function createPost({ slug, title, lang = 'zh-CN', tags = [], date = new Date(), directory = join(root, 'src/content/posts') }) {
  checkSlug(slug);
  if (!['zh-CN', 'en'].includes(lang)) throw new Error('Language must be zh-CN or en.');
  // JSON strings are valid YAML quoted strings, including titles with quotes/colons.
  const source = `---\ntitle: ${JSON.stringify(titleFor(slug, title))}\ndescription: ${JSON.stringify(POST_DESCRIPTION_PLACEHOLDER)}\npublishedAt: "${date.toISOString().slice(0, 10)}"\ntags: ${JSON.stringify(tags)}\nlang: ${lang}\ndraft: true\nfeatured: false\n---\n\n`;
  return writeNew(join(directory, slug + '.md'), source);
}

/** Next free `order` value, so a new project lands at the end of the list. */
async function nextOrder(directory) {
  let max = -1;
  let files = [];
  try { files = await readdir(directory, { recursive: true }); } catch {}
  for (const file of files.filter(name => name.endsWith('.md'))) {
    const order = (await readFile(join(directory, file), 'utf8')).match(/^order:\s*(\d+)\s*$/m);
    if (order) max = Math.max(max, Number(order[1]));
  }
  return max + 1;
}

/** @param {{ slug: string, title?: string, tech?: string[], date?: Date, directory?: string }} options */
export async function createProject({ slug, title, tech = [], date = new Date(), directory = join(root, 'src/content/projects') }) {
  checkSlug(slug);
  const order = await nextOrder(directory);
  const source = `---\ntitle: ${JSON.stringify(titleFor(slug, title))}\nsummary: ${JSON.stringify(PROJECT_SUMMARY_PLACEHOLDER)}\nperiod: "${date.getUTCFullYear()}"\norder: ${order}\nfeatured: false\ndraft: true\ntech: ${JSON.stringify(tech)}\nlinks: []\n#  - label: GitHub\n#    href: https://github.com/MingLLuo/${slug.split('/').at(-1)}\n---\n\n`;
  return writeNew(join(directory, slug + '.md'), source);
}

const list = value => value?.split(',').map(item => item.trim()).filter(Boolean) ?? [];

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        project: { type: 'boolean' },
        title: { type: 'string' },
        lang: { type: 'string' },
        tags: { type: 'string' },
        tech: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    if (values.help || positionals.length === 0) {
      console.log('Usage: pnpm new:post <slug> [--title "文章标题"] [--lang zh-CN|en] [--tags "Python,C"]');
      console.log('       pnpm new:project <slug> [--title "Project"] [--tech "Go,Rust"]');
      console.log('Creates an unpublished draft (visible in pnpm dev); existing files are never overwritten.');
    } else {
      if (positionals.length !== 1) throw new Error('Provide one slug; use --title for the title.');
      const [slug] = positionals;
      const path = values.project
        ? await createProject({ slug, title: values.title, tech: list(values.tech) })
        : await createPost({ slug, title: values.title, lang: values.lang, tags: list(values.tags) });
      console.log('Created draft: ' + path);
      console.log(`Preview with pnpm dev; publish with pnpm publish:${values.project ? 'project' : 'post'} ${slug}`);
    }
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Entry already exists; nothing was overwritten.' : error.message);
    process.exitCode = 1;
  }
}
