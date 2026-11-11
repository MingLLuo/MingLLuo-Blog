import siteConfig from '../../site.config';
import { getAllPapers } from './papers';

/** Keep links in the header/sidebar aligned with the sections that actually render. */
export function getNavigationLinks() {
  return siteConfig.navLinks.filter(link => {
    if (link.href === '/#research') return siteConfig.showResearch && getAllPapers().length > 0;
    return true;
  });
}
