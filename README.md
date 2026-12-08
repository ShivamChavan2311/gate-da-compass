# GATE DA Compass

A static React, TypeScript and Vite workspace for GATE Data Science and Artificial Intelligence 2027. It uses local browser storage and bundled KaTeX. Lessons, practice scoring, progress, search, and analytics run in the browser. The official paper and source links open separate documents.

## Run locally

Use Node.js 24, npm, and Python 3. Poppler provides `pdftotext` for content imports. The current bank is checked in, so setup and builds do not require downloading the source PDFs.

```sh
npm ci
python3 scripts/validate_content.py
npm run dev
```

Production build and browser checks:

```sh
npm run build
npx playwright install chromium
npm test
npm run preview
```

Set `CHROMIUM_PATH=/path/to/chromium` for an existing compatible Chromium installation. The tests mount the production build under `/gate-da-compass/`.

## Rebuild the content

```sh
git clone https://github.com/DS-AI-GATE/dsai-gate.git inputs/dsai-gate
git -C inputs/dsai-gate checkout 425b38323fc20465e5bc707ec3a4a43c224e13a5
(cd inputs/dsai-gate && sha256sum -c PYQ/SHA256SUMS)
python3 scripts/import_content.py inputs/dsai-gate
python3 scripts/validate_content.py
npm run build
```

The importer reads the master papers for official question locations and the final keys for marks, question types, sections, sessions and answers. It checks the 65-question, 100-mark structure and writes a private review summary to `review/import.json`. It publishes only the checked metadata and links. The source PDFs retain all text, equations, tables and figures. Keep raw paper files under `inputs/`. If a replacement PDF yields incomplete headings, verify the source hash and use local OCR on a separate copy before reimporting. Inspect page locations and keys manually before accepting the revision.

- Exam configuration lives in `content/config.json`. Set `examTimestamp` to an official ISO 8601 timestamp with the explicit `+05:30` offset. If only the DA date is confirmed, put midnight IST in the timestamp and set `examDateOnly` to true. Update the schedule URL to the official notice. The current DA session is pending.
- Add a paper and key to the input `PYQ/` directory using the existing `DA.PYQ.YEAR.pdf` and `DA.PYQ.Keys.YEAR.pdf` names. Verify the official year header, file hashes, and format. Add its row of question-order lesson IDs to `content/classification.txt`, and update the source URL mapping in `scripts/import_content.py`. Review the 2027 comparison window and forecast copy before including a later paper.
- Change lesson notes, scope, formulas or original questions in `content/lessons.txt`. Each row contains subject ID, subject name on the first row for that subject, stable lesson ID, title, scope, summary, LaTeX, example, trap, practice prompt, options, answer, and worked solution, separated by pipes. Keep stable IDs to preserve student history. Update the independent numerical checks when editing those questions.
- The 2027 DA and GA PDFs are linked in the app. The repository snapshot supplies papers, keys and the subject reading links. Its license is preserved in `LICENSE-source`. Content bank and browser progress have independent version fields.

## Deploy to GitHub Pages

GitHub Free supports Pages from public repositories. For a private repository, check your account plan or use the static hosting alternative below. No domain or server is required.

1. Create a public GitHub repository named `gate-da-compass`. From this project directory, with the GitHub repository URL substituted:

   ```sh
   git init -b main
   git add .
   git commit -m "Build GATE DA Compass"
   git remote add origin https://github.com/YOUR-ACCOUNT/gate-da-compass.git
   git push -u origin main
   ```

2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions** for the source.
3. In **Actions → Deploy GATE DA Compass**, click **Run workflow** on `main`.
4. Open the deployment URL shown in the Actions job. The usual URL is `https://YOUR-ACCOUNT.github.io/gate-da-compass/`. Vite uses relative asset paths and hash routes, so refreshing a lesson under this project path works.

Official instructions are available in [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Using custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

Alternatively, build `dist/` and upload its contents with [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). Use the free `pages.dev` URL. The student app requires no account on either host.

## Editorial handoff

| Paper | Indexed questions | Total marks | Graded key records |
| --- | ---: | ---: | ---: |
| 2024 | 65 | 100 | 64 |
| 2025 | 65 | 100 | 65 |
| 2026 | 65 | 100 | 65 |

2024 Q59 is marked MTA in the official key and is available for review only. All 195 items have a first-pass primary topic. Verify ambiguous cross-topic labels before using subject totals as a formal published analysis. The reference image guided the split by subject, year and mark value. The site derives its figures from the indexed records.

The 33 units cover the official outline at a grouped level, with one formula or recall rule and one original worked practice problem per unit. Dedicated explanations and additional examples are still needed for individual items within those groups, especially hypothesis tests, tuple calculus, compression, sampling-based inference, and closely related classification models. The PYQs use their official source PDFs for prompts and diagrams. Most have an accepted answer or range and no site-authored solution. The separately uploaded papers could not be reopened in this run, so the repository copies are the imported source.
