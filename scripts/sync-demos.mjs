// Refreshes the browser demos in public/projects/ from the project repos checked out
// beside this one (../alternative-signals and ../schedule-scoop), and the copies of this
// site's own styles and fonts that the demo pages use (public/demo-assets/).
//
// Run `node scripts/sync-demos.mjs` after one of those projects, or src/styles, changes.
// The demo pages themselves (each demo's index.html, its own scripts and styles) are
// written by hand and are not touched. pdf-lib (1.17.1) is kept as downloaded.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const site = new URL('../', import.meta.url);
const code = new URL('../../', import.meta.url);
const out = new URL('../public/', import.meta.url);
const read = (path) => readFileSync(new URL(path, code), 'utf8');
const write = (path, text) => writeFileSync(new URL(path, out), text);

/** Replaces text that must be there, so a change in the source project fails loudly. */
function swap(text, from, to, what) {
  const next = text.replace(from, to);
  if (next === text) throw new Error(`Nothing to replace: ${what}`);
  return next;
}

// What a demo page may do. They cannot use the main site's policy of naming each script by
// its hash, because the reports and the extension come with scripts written into the page.
// In exchange, a demo page may not contact anything at all. (Frames may show a blob because
// Firefox and Safari treat a file download started inside a frame as a load of that frame.)
const POLICY = `<meta http-equiv="content-security-policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'">`;

// The look: this site's own tokens, base styles and fonts.
mkdirSync(new URL('demo-assets/', out), { recursive: true });
for (const [source, target] of [
  ['src/styles/tokens.css', 'tokens.css'],
  ['src/styles/base.css', 'base.css'],
  ['node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'figtree.woff2'],
  ['node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2', 'bricolage.woff2'],
]) cpSync(new URL(source, site), new URL(`demo-assets/${target}`, out));
const header = readFileSync(new URL('demos/header.html', import.meta.url), 'utf8');

// Alternative Signals: the three finished reports, with the chart library served from here.
// The watchlist and alerts pages are daily tools, so a fixed copy would only go stale.
const REPORTS = 'projects/alternative-signals/reports';
const PLOTLY = 'plotly-4.1.1.min.js';
const plotlyFile = new URL(`${REPORTS}/${PLOTLY}`, out);
if (!existsSync(plotlyFile)) {
  // A fresh download is checked against the hash the reports name. One author's address in a
  // licence comment is then taken out (this repository holds no email address), so the copy
  // kept here no longer matches that hash, and the pages below stop asking for it.
  const original = Buffer.from(await (await fetch(`https://cdn.plot.ly/${PLOTLY}`)).arrayBuffer());
  const digest = createHash('sha256').update(original).digest('base64');
  if (!read('alternative-signals/reports/report.html').includes(`sha256-${digest}`)) throw new Error(`${PLOTLY} does not match the hash in the reports`);
  writeFileSync(plotlyFile, swap(original.toString('utf8'), /<[^<>@\s]+@[^<>@\s]+>/, '', 'address in the chart library'));
}
for (const [source, target] of [['report', 'signals'], ['congress', 'congress'], ['sectors', 'sectors']]) {
  let html = read(`alternative-signals/reports/${source}.html`);
  html = swap(html, new RegExp(`src="https://cdn\\.plot\\.ly/${PLOTLY.replaceAll('.', '\\.')}"[^>]*>`), `src="/${REPORTS}/${PLOTLY}">`, 'plotly address');
  html = swap(html, '<main>', '<main>\n<p><a href="/projects/alternative-signals">← Back to Alternative Signals</a></p>', 'main');
  html = swap(html, '<style>', `${POLICY}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/demo-assets/tokens.css">
<link rel="stylesheet" href="/demo-assets/base.css">
<link rel="stylesheet" href="/demo-assets/demos.css">
<style>`, 'styles');
  html = swap(html, '</style>', `</style>
<link rel="stylesheet" href="/${REPORTS}/report.css">`, 'end of styles');
  html = swap(html, '<body>', `<body>\n${header}`, 'body');
  mkdirSync(new URL(`${REPORTS}/${target}/`, out), { recursive: true });
  write(`${REPORTS}/${target}/index.html`, html);
}

// ScheduleScoop: the extension's own files (GPL-3.0, see ext/LICENSE). Changed here: the
// feedback address is removed, the sample address in the feedback form is reworded, and the
// two pages get the policy above and the scripts that stand in for the browser.
const from = new URL('schedule-scoop/', code);
const to = new URL('projects/schedule-scoop/ext/', out);
mkdirSync(to, { recursive: true });
for (const path of ['src', 'images', 'popup.css', 'LICENSE']) cpSync(new URL(path, from), new URL(path, to), { recursive: true });
write('projects/schedule-scoop/ext/popup.js', swap(read('schedule-scoop/popup.js'), /const FEEDBACK_WEBHOOK = '[^']*';/, "const FEEDBACK_WEBHOOK = ''; // Removed for the demo.", 'feedback address'));
let popup = read('schedule-scoop/popup.html');
popup = swap(popup, /placeholder="[^"@]*@[^"]*"/, 'placeholder="Your email address"', 'sample address');
popup = swap(popup, '<head>', `<head>\n  ${POLICY}`, 'popup head');
popup = swap(popup, '<script src="src/schedule.js">', '<script src="../popup-stub.js"></script>\n  <script src="src/schedule.js">', 'popup scripts');
popup = swap(popup, '<script type="module" src="popup.js"></script>', '<script type="module" src="popup.js"></script>\n  <script type="module" src="../popup-limits.js"></script>', 'popup module');
write('projects/schedule-scoop/ext/popup.html', popup);
let central = read('schedule-scoop/tests/fixtures/detail-schedule.sample.html');
central = central.replaceAll(' href="http://culearn.carleton.ca/"', '');
central = swap(central, '</head>', `${POLICY}
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="../central.css">
<script src="../central-stub.js"></script>
${['schedule', 'carleton-parse', 'export', 'status-card'].map((name) => `<script src="src/${name}.js"></script>`).join('\n')}
</head>`, 'sample head');
write('projects/schedule-scoop/ext/central.html', central);
