# Mobile Image Search

[Open Mobile Image Search](https://pho9ubenaa.github.io/mobile-image-search/) on your phone. Choose one image, then tap **Search with Google Lens** to see results in the same tab.

The image goes directly from your browser to Google and is sent only when you press the search button. This site is not affiliated with Google. It uses a Google Lens web upload endpoint that can change without notice. If a search fails, try [Google's official image search instructions](https://support.google.com/websearch/answer/1325808).

## Development

With Node.js 24, run from the repository root:

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173>.

To run the unit and browser tests:

```sh
npm test
npx playwright install chromium webkit
npm run test:browser
```

The browser tests do not send files to Google.

## Workflow checks and deployment

To lint workflows locally, install `ghalint`, `zizmor`, `actionlint`, and `shellcheck`, then authenticate with `gh auth login` or set `GH_TOKEN`:

```sh
bash scripts/lint-actions.sh
```

Run the lint script manually when changing workflows. GitHub Actions publishes `public/` to GitHub Pages on pushes to `main`, without running the lint script or building the site.
