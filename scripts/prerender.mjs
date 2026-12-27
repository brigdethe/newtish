// Last step of `npm run build`: writes a ready-made HTML file for every page, as the original site serves.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const serverDir = "node_modules/.prerender";
await build({ logLevel: "warn", build: { ssr: "src/entry-server.tsx", outDir: serverDir, emptyOutDir: true, copyPublicDir: false } });
const { pages, render } = await import(pathToFileURL(path.resolve(serverDir, "entry-server.js")).href);

const template = fs.readFileSync("dist/index.html", "utf8");
const escape = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const swap = (html, find, replacement) => { if (!find.test(html)) throw new Error(`index.html is missing ${find}`); return html.replace(find, () => replacement); };

for (const { path: page, picture } of pages) {
  const { html, title, description } = render(page);
  let out = swap(template, /<div id="root"><\/div>/, `<div id="root">${html}</div>`);
  out = swap(out, /<title>.*?<\/title>/, `<title>${escape(title)}</title>`);
  out = swap(out, /<meta name="description" content="[^"]*"/, `<meta name="description" content="${escape(description)}"`);
  out = swap(out, /<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${escape(title)}"`);
  out = swap(out, /<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${escape(description)}"`);
  out = swap(out, /<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${picture}"`);
  const file = path.join("dist", page === "/" ? "index.html" : `${page}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
}
console.log(`prerender: ${pages.length} pages written`);
