# Landiqoo Dashboard (private admin tool)

Its own repository, published at https://landiqoodevs.github.io/Landiqoodashboard/ . The public website lives in the `Landiqoo` repository and hosts the client handoff page (`handoff.html`).

## Files
- `index.html`, `app.js`, `store.js`, `dashboard.css`: the dashboard (plain HTML, CSS, JavaScript; no build step)
- `js/config.js`: connection settings (keep it identical to the website repository's `js/config.js`)
- `js/handoff-view.js`: renders the client handoff preview
- `appwrite/SETUP.md`: step-by-step backend setup (about 20 minutes)
- `appwrite/functions/landiqoo-api/`: the Appwrite function that sends client emails and serves handoff pages

## Until it is connected
With the Appwrite values empty, the live dashboard shows "not connected yet" and nothing else. To try the demo mode (browser-only, sample data) open it on your own computer (`npx serve .`) or add `?demo=1` to the address.

## Card images
Paste a project's live website link in the editor and the dashboard fetches a screenshot for its portfolio card through Microlink (free key, 25 requests a day, set in Settings; the key stays in your browser). You can remove it or paste your own image link. Settings > Export portfolio.json publishes the list without a database.

## Publish
```
git add .
git commit -m "Standalone dashboard"
git push
```
Then follow `appwrite/SETUP.md`. The dashboard is hidden from search engines (noindex) but is protected by your Appwrite login, not by its address.
