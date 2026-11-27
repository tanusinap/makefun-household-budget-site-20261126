// RumahBudget hand-in (Node 22, standard library only).
//
// The site lives in this directory's app/ folder: plain static files a browser
// opens at app/index.html (no build step, no libraries, nothing fetched over
// the network). This program hands it in: it copies app/ and screenshots/
// from beside this file into the output directory and writes dossier.json,
// the summary the judge reads (screenshots, first-load files and bytes, and
// the source), using the vendored make.fun library. vendor/makefun-frontend.ts
// must stay exactly as the kit shipped it: the scorer rebuilds the dossier
// with its own copy and compares the two byte for byte.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Directory holding this file (the repository root) and the output directory.
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory has to exist before anything can be written into it.
try {
  mkdirSync(out, { recursive: true });
} catch (err) {
  console.error(`cannot create output directory ${out}: ${err.message}`);
  process.exit(1);
}

// Copy the site itself: index.html, style.css, app.js and data.js. A failure
// here is reported but does not stop the run: the dossier write below is the
// graded artifact, and that is the step that decides the exit code. (In
// practice a missing app/ makes buildDossier fail, which is caught at the
// dossier step and exits non-zero there.)
try {
  cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
} catch (err) {
  console.error(`warning: could not copy app/ (index.html, style.css, app.js, data.js) to ${out}/app: ${err.message}`);
}

// Copy the screenshots when they are present. They are optional to the copy
// step itself, but the dossier refuses an entry with none, so a failure here
// is also only a warning and the dossier step below is what decides.
try {
  if (existsSync(join(here, 'screenshots'))) {
    mkdirSync(join(out, 'screenshots'), { recursive: true });
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  } else {
    console.error('warning: no screenshots/ directory beside main.ts');
  }
} catch (err) {
  console.error(`warning: could not copy screenshots/ to ${out}/screenshots: ${err.message}`);
}

// Build the dossier with the scorer's own caps (from the kit's gate): only
// text_max_bytes shapes the bytes; the other limits refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files and directories in app/ or 16 MiB of app files).
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      app_max_files: 993,
      app_max_bytes: 16777216,
    }),
  );
} catch (err) {
  console.error(`cannot write dossier.json in ${out}: ${err.message}`);
  process.exit(1);
}

console.log(`wrote ${join(out, 'dossier.json')}`);
