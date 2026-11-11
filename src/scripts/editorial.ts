let cleanup: (() => void) | undefined;
type SearchEntry = { url: string; meta: { title?: string }; excerpt: string };
type Pagefind = { search: (query: string) => Promise<{ results: { data: () => Promise<SearchEntry> }[] }> };
let pagefind: Promise<Pagefind> | undefined;

function setup() {
  cleanup?.();
  const controller = new AbortController();
  const { signal } = controller;
  const root = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: dark)");
  const themeButton = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  const storedTheme = () => { try { return localStorage.getItem("site-theme"); } catch { return null; } };
  const applyTheme = (dark: boolean) => {
    root.classList.toggle("dark", dark);
    root.dataset.theme = dark ? "dark" : "light";
    themeButton?.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    themeButton?.setAttribute("title", dark ? "Switch to light mode" : "Switch to dark mode");
  };
  const initial = storedTheme();
  applyTheme(initial === "dark" || (initial !== "light" && media.matches));
  themeButton?.addEventListener("click", () => {
    const dark = !root.classList.contains("dark");
    applyTheme(dark);
    try { localStorage.setItem("site-theme", dark ? "dark" : "light"); } catch { /* Optional persistence. */ }
  }, { signal });
  media.addEventListener("change", event => { if (!["light", "dark"].includes(storedTheme() ?? "")) applyTheme(event.matches); }, { signal });

  const dialog = document.querySelector<HTMLDialogElement>("#search-dialog");
  const input = document.querySelector<HTMLInputElement>("#search-input");
  const results = document.querySelector<HTMLOListElement>("#search-results");
  const status = document.querySelector<HTMLElement>("#search-status");
  let opener: HTMLElement | null = null;
  let sequence = 0;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  const openSearch = () => {
    if (!dialog || dialog.open) return;
    opener = document.activeElement as HTMLElement;
    dialog.showModal();
    input?.focus();
  };
  document.querySelector("[data-search-open]")?.addEventListener("click", openSearch, { signal });
  document.querySelector("#search-close")?.addEventListener("click", () => dialog?.close(), { signal });
  dialog?.addEventListener("close", () => opener?.focus(), { signal });
  dialog?.addEventListener("keydown", event => {
    // A search input consumes the first Escape to clear its value in some browsers.
    if (event.key === "Escape") { event.preventDefault(); dialog.close(); }
  }, { signal });
  dialog?.addEventListener("click", event => {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    }
  }, { signal });
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openSearch(); }
  }, { signal });
  async function search(query: string, request: number) {
    if (!status || !results) return;
    if (!query) {
      results.replaceChildren();
      status.textContent = "Search titles and the full text of published notes.";
      return;
    }
    status.textContent = "Searching…";
    try {
      const indexUrl = "/pagefind/pagefind.js";
      pagefind ??= import(/* @vite-ignore */ indexUrl).catch(error => { pagefind = undefined; throw error; });
      const found = await (await pagefind).search(query);
      const entries = await Promise.all(found.results.slice(0,10).map(result => result.data()));
      if (request !== sequence || signal.aborted) return;
      results.replaceChildren();
      for (const entry of entries) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = entry.url.replace(/\/$/, "");
        link.textContent = entry.meta.title ?? "Untitled note";
        const excerpt = document.createElement("p");
        excerpt.textContent = new DOMParser().parseFromString(entry.excerpt, "text/html").body.textContent;
        li.append(link, excerpt); results.append(li);
      }
      status.textContent = found.results.length ? found.results.length + (found.results.length === 1 ? " note found" : " notes found") : "No notes found. Try another term.";
    } catch {
      if (request === sequence && !signal.aborted) status.textContent = import.meta.env.DEV ? "Search uses the built index. Run pnpm build and pnpm preview to test search." : "Search is unavailable. Please try again, or browse Writing.";
    }
  }
  input?.addEventListener("input", () => {
    const request = ++sequence;
    clearTimeout(debounce);
    debounce = setTimeout(() => void search(input.value.trim(), request), 160);
  }, { signal });

  const resetTimers: ReturnType<typeof setTimeout>[] = [];
  document.querySelectorAll<HTMLPreElement>(".post-body pre").forEach(pre => {
    if (pre.parentElement?.classList.contains("code-frame")) return;
    const code = pre.querySelector("code");
    if (!code) return;
    const frame = document.createElement("div"); frame.className = "code-frame";
    const bar = document.createElement("div"); bar.className = "code-toolbar"; bar.setAttribute("data-pagefind-ignore", "");
    const language = document.createElement("span"); language.textContent = pre.dataset.language ?? code.className.match(/language-(\S+)/)?.[1] ?? "Code";
    const copy = document.createElement("button"); copy.type = "button"; copy.textContent = "Copy"; copy.setAttribute("aria-label", "Copy code"); copy.setAttribute("aria-live","polite");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
        copy.textContent = "Copied";
      } catch { copy.textContent = "Select to copy"; }
      resetTimers.push(setTimeout(() => { copy.textContent = "Copy"; }, 1800));
    }, { signal });
    bar.append(language, copy); pre.before(frame); frame.append(bar, pre);
    pre.tabIndex = 0; pre.setAttribute("aria-label", "Code block");
  });

  document.querySelectorAll<HTMLElement>(".post-body table, .post-body .katex-display").forEach(element => {
    element.tabIndex = 0;
    element.setAttribute("aria-label", element.tagName === "TABLE" ? "Scrollable table" : "Scrollable formula");
  });

  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-toc-link]"));
  const ids = [...new Set(tocLinks.map(link => decodeURIComponent(link.hash.slice(1))))];
  const headings = ids.map(id => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  const profileLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-home-section]'));
  const profileSections = Array.from(document.querySelectorAll<HTMLElement>('[data-profile-section]'));
  let frame = 0;
  const updateContents = () => {
    frame = 0;
    let active = headings[0]?.id;
    for (const heading of headings) if (heading.getBoundingClientRect().top <= 120) active = heading.id;
    tocLinks.forEach(link => {
      if (decodeURIComponent(link.hash.slice(1)) === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    if (profileSections.length) {
      let section = profileSections[0].id;
      for (const item of profileSections) if (item.getBoundingClientRect().top <= 160) section = item.id;
      profileLinks.forEach(link => {
        if (link.dataset.homeSection === section) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  };
  const queueContents = () => { if (!frame) frame = requestAnimationFrame(updateContents); };
  window.addEventListener("scroll", queueContents, { signal, passive: true });
  updateContents();
  tocLinks.forEach(link => link.addEventListener("click", () => {
    // Close the small-screen disclosure after choosing a destination.
    const disclosure = link.closest<HTMLDetailsElement>("details");
    if (disclosure) disclosure.open = false;
  }, { signal }));
  cleanup = () => {
    controller.abort(); clearTimeout(debounce); resetTimers.forEach(clearTimeout);
    cancelAnimationFrame(frame); sequence++;
  };
}
document.addEventListener("astro:page-load", setup);
document.addEventListener("astro:before-swap", () => cleanup?.());
