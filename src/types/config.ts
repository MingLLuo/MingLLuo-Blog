/** The settings consumed by this site; page content lives in src/data and src/content. */
export interface SocialLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  title: string;
  author: string;
  description: string;
  siteUrl: string;
  language: string;
  locale: string;
  favicon: string;
  keywords: string[];
  profileImage: string;
  ogImage: string;
  ogImageAlt: string;
  ogImageWidth: number;
  ogImageHeight: number;
  showResearch: boolean;
  affiliations: { role: string; institution: string; url?: string }[];
  researchInterests: string[];
  socialLinks: SocialLink[];
  navLinks: { label: string; href: string }[];
}
