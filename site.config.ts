import type { SiteConfig } from './src/types/config';
import profile from './src/data/profile.json';

const siteConfig: SiteConfig = {
  author: profile.name,
  title: `${profile.name} — ${profile.handle}`,
  siteUrl: 'https://minglluo.cn',
  description: profile.bio,
  language: 'en',
  locale: 'en_US',
  favicon: '/favicon-32.png',
  keywords: [],
  profileImage: '/cat-mark.png',
  ogImage: '/social.png',
  ogImageAlt: `${profile.name} · ${profile.handle} — ${profile.home.headlineLines.join(' ')}`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  showResearch: true,
  navLinks: [
    { href: '/#about', label: 'About' },
    { href: '/#research', label: 'Research' },
    { href: '/notes', label: 'Notes' },
  ],
  socialLinks: [{ href: profile.github, label: 'GitHub' }],
  affiliations: [{ institution: profile.institution, role: profile.role }],
  researchInterests: profile.interests,
};

export default siteConfig;
