// Turns the Markdown documents into web pages.
// Usage: npm ci && node build.mjs [output folder]
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import site from "./site.config.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const docs = join(here, "..");
const out = resolve(process.argv[2] ?? docs);

const plain = (html) => html.replace(/<[^>]+>/g, "");
// Same rule as GitHub, so links between sections work in both places.
const slug = (text) =>
  plain(text).toLowerCase().replace(/&[a-z0-9#]+;/g, "").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");

const link = (href) => {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  const [file, hash] = href.split("#");
  const page = site.pages.find((p) => p.source === file);
  if (page) return page.file + (hash ? `#${hash}` : "");
  return new URL(href, `${site.repo}/blob/main/docs/`).href;
};

function render(source) {
  const sections = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = slug(html);
        if (depth === 2) sections.push({ id, title: plain(html).replace(/^\d+\.\s*/, "") });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        return `<a href="${link(href)}">${this.parser.parseInline(tokens)}</a>`;
      },
      image: ({ href, text }) => figure(href, text),
      paragraph({ tokens }) {
        const html = this.parser.parseInline(tokens);
        return html.startsWith("<figure") ? html : `<p>${html}</p>\n`;
      },
      code({ text, lang }) {
        if (lang === "mermaid") return figure(...site.mermaid);
        return `<pre tabindex="0"><code>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code></pre>\n`;
      },
      html: ({ text }) => {
        const image = text.match(/^\s*<img src="([^"]+)" alt="([^"]*)">\s*$/);
        return image ? figure(image[1], image[2]) : text;
      },
    },
  });
  const html = marked
    .parse(source)
    .replaceAll("<table>", '<div class="table" tabindex="0"><table>')
    .replaceAll("</table>", "</table></div>");
  return { html, sections };
}

const figure = (src, alt) =>
  `<figure><a href="${src}" title="Open full size"><img src="${src}" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy"></a></figure>\n`;

const template = readFileSync(join(here, "page.html"), "utf8");
for (const page of site.pages) {
  const source = page.prepare(readFileSync(join(docs, page.source), "utf8"));
  const { html, sections } = render(source);
  const values = {
    ...site,
    ...page,
    content: html,
    contents: sections.map((s) => `<li><a href="#${s.id}">${s.title}</a></li>`).join("\n        "),
  };
  const filled = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (values[key] === undefined) throw new Error(`Missing value: ${key}`);
    return values[key];
  });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, page.file), filled);
}
if (out !== resolve(docs)) {
  for (const folder of site.assets) cpSync(join(docs, folder), join(out, folder), { recursive: true });
}
console.log(`Built ${site.pages.map((p) => p.file).join(", ")} in ${out}`);
