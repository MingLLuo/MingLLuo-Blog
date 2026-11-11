import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const source = fileURLToPath(new URL('src/assets/brand/cat-original.png', root));
const output = (name) => fileURLToPath(new URL('public/' + name, root));

// Resize the approved image without recoloring, cropping, or discarding alpha.
for (const [name, size] of [['cat-mark.png', 256], ['favicon-32.png', 32], ['favicon-16.png', 16]]) {
  await sharp(source).resize(size, size, { fit: 'contain' }).png().toFile(output(name));
}
await sharp(source).resize(180, 180).flatten({ background: '#F6F4EF' }).png().toFile(output('apple-touch-icon.png'));

const profile = JSON.parse(await readFile(new URL('src/data/profile.json', root), 'utf8'));
const escapeXml = (value) => value.replace(/[&<>"']/g, (char) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[char]));
const cat = (await readFile(source)).toString('base64');
const social = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F6F4EF"/>
  <path d="M80 80H1120M80 550H1120M320 128V502" fill="none" stroke="#D7CEC3"/>
  <image x="93" y="190" width="186" height="186" xlink:href="data:image/png;base64,${cat}"/>
  <text x="186" y="415" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="21" letter-spacing="1" fill="#8A4B35">${escapeXml(profile.handle)}</text>
  <text x="378" y="182" font-family="Helvetica,Arial,sans-serif" font-size="15" letter-spacing="3" fill="#8A4B35">${escapeXml(profile.home.eyebrow.toUpperCase())}</text>
  <text x="374" y="291" font-family="Georgia,serif" font-size="88" fill="#302C28">${escapeXml(profile.name)}<tspan fill="#8A4B35">.</tspan></text>
  <text x="378" y="360" font-family="Georgia,serif" font-size="37" fill="#302C28">${escapeXml(profile.home.headlineLines.join(" "))}</text>
  <text x="378" y="447" font-family="Helvetica,Arial,sans-serif" font-size="21" fill="#70665E">${escapeXml(profile.role)} · ${escapeXml(profile.institutionShort)}</text>
  <text x="1120" y="589" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="18" fill="#70665E">minglluo.cn</text>
</svg>`;
await sharp(Buffer.from(social)).png().toFile(output('social.png'));
console.log('Built cat mark, favicons, Apple touch icon, and social image.');
