# Choudhary & Jha Associates

A GitHub-ready Next.js App Router project for a Ghaziabad property consultancy. The public website is server-rendered. Property, article, media and video changes appear on subsequent page requests. The private dashboard supports invited owners, editors and lead managers.

## Run the local demonstration

Install Node.js 24 LTS and npm, then open a terminal in the extracted project folder.

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. The complete demo works without a Supabase account, API key or network connection after dependency installation. Film, fonts, images, the plot journal and its captions are bundled. Maps and the company YouTube player load only when requested.

Open **http://localhost:3000/admin/login** and select **Open local sandbox**. There is no shared password. The development process checks the loopback host before issuing a local cookie. Editing persists in the ignored `.local/` directory. Seed files under `content/` are loaded once per new sandbox. A fresh checkout starts with twelve fictional listings, six original articles and two video entries. To keep an existing sandbox, back up its directory before starting a new one.

## Verify

```sh
npm test
npm run lint
npm run build
npm run typecheck
npm run qa
npm run qa:production
```

The browser suites start isolated HTTP servers. Preview QA uses a separate local database under `.local/qa/` and a separate build directory. All hosted credentials and notification settings are blank for these suites. Linux uses a headless Chromium binary from a dev dependency. On macOS or Windows run `npx playwright install chromium` before browser QA. Reports and viewport screenshots go into ignored `test-results/` directories. The CI workflow runs checks only.

## Production rehearsal

```sh
npm run build
npm start
```

Open **http://localhost:3000**. A production build always disables the local CMS login and sample database. With no backend, public pages offer a requirements form and published collections remain empty. Intake stays in demonstration mode until explicitly enabled. The public pages and database access both exclude draft, archived and demo records. For local development against a dedicated test Supabase project set `CONTENT_MODE=live` in `.env.local`. Use separate credentials and buckets for staging and the live agency.

## Repository and hosting

The ZIP is suitable for committing to a GitHub repository. Keep `.env.local`, `.local/`, dependencies, build outputs and QA artifacts out of Git. When authorised to deploy, import the repository in Vercel, select the Next.js preset, Node.js 24.x and the project root. Use `npm ci` for install, `npm run build` for build and the default Next.js output directory. GitHub Pages serves static files and cannot run this project's private publishing and form endpoints.

Configure the Vercel environment privately using the names in `.env.example`. Add Supabase's URL, anonymous/publishable compatible key and server-side service-role secret. Use the approved HTTPS base URL after host control has been established. Connect the production domain only after client approval. Deployment configuration changes require a deployment. Routine publishing, availability and price changes are database operations.

## Handover

- [Database, auth, storage and notifications](docs/setup.md)
- [Client editing guide](docs/editing.md)
- [Public and private routes](docs/routes.md)
- [Photograph, film and font rights](docs/assets.md)
- [Private verification and launch checklist](docs/source-checks.md)
- [Checks and known limits](docs/qa.md)

No external analytics are installed. Do not put verification papers in the public media library.
