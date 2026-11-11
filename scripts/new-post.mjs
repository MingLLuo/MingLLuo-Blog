import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

/** @param {{ slug: string, title?: string, lang?: string, date?: Date, directory?: string }} options */
export async function createPost({ slug, title, lang = 'zh-CN', date = new Date(), directory = join(root, 'src/content/posts') }) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(slug ?? '')) {
    throw new Error('Use a lowercase slug, e.g. my-note or cryptography/my-note.');
  }
  if (!['zh-CN', 'en'].includes(lang)) throw new Error('Language must be zh-CN or en.');
  const path = join(directory, slug + '.md');
  const heading = title?.trim() || slug.split('/').at(-1).replaceAll('-', ' ');
  // JSON strings are valid YAML quoted strings, including titles with quotes/colons.
  const source = `---\ntitle: ${JSON.stringify(heading)}\ndescription: "Write a short summary before publishing."\npublishedAt: "${date.toISOString().slice(0, 10)}"\ntags: []\nlang: ${lang}\ndraft: true\nfeatured: false\n---\n\n`;
  await mkdir(dirname(path), { recursive: true });
  // Never overwrite an existing article, even if the same command is run twice.
  await writeFile(path, source, { flag: 'wx' });
  return path;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { title: { type: 'string' }, lang: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    });
    if (values.help || positionals.length === 0) {
      console.log('Usage: pnpm new:post <slug> [--title "文章标题"] [--lang zh-CN|en]');
      console.log('Creates an unpublished draft; existing files are never overwritten.');
    } else {
      if (positionals.length !== 1) throw new Error('Provide one slug; use --title for the article title.');
      console.log('Created draft: ' + await createPost({ slug: positionals[0], title: values.title, lang: values.lang }));
    }
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Article already exists; nothing was overwritten.' : error.message);
    process.exitCode = 1;
  }
}
