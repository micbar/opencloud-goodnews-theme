# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Keycloak theme for OpenCloud: the login page shows news from goodnews.eu. It is a fork of `Oussemasahbeni/keycloakify-editor` with the visual editor removed. The only package is **`packages/shadcn-theme`** (`@keycloakify-editor/shadcn-theme`), built with React 19, TypeScript, Tailwind CSS v4, shadcn/ui, and Keycloakify v11. It produces a `.jar` deployed to Keycloak's `providers/` directory. `deploy/` holds the opencloud-compose files (nginx proxy for the feed, notice, status).

## Monorepo Layout & Commands

Workspace glob (`pnpm-workspace.yaml`): `packages/*`. Shared dependency versions are pinned via pnpm `catalog:` (React 19, Tailwind 4, Vite, TypeScript). Package manager: pnpm 12.

The package uses `#/` imports defined by `package.json` `imports` (Node subpath imports, shadcn "package imports" style) — not tsconfig `paths`. `#/components/*` → `*.tsx`, `#/lib/*` and `#/hooks/*` → `*.ts` are imported **without** an extension; everything else goes through `#/*` → `./src/*` and **must** include it (`#/login/i18n.ts`, `#/features/.../index.ts`). Don't use `@/`.

Root scripts (`package.json`) delegate to a package with `pnpm -F`:

```bash
pnpm theme:dev                   # Vite dev server for the theme (UI dev)
pnpm theme:storybook             # Storybook on port 6006 (primary theme dev workflow)
pnpm theme:build-storybook       # Build static Storybook
pnpm theme:build-keycloak-theme  # Full build → outputs .jar in packages/shadcn-theme/dist_keycloak/
pnpm theme:prepare               # prepare-publish script
pnpm fmt                         # oxfmt (write) across the whole repo (fmt:check to verify)
```

Type checking: Vite never type-checks. The theme's `build` runs `tsc -b` first (the `create-vite` template form — its `tsconfig.json` is references-only, so plain `tsc` would check nothing).

To run any package-local script directly: `pnpm -F @keycloakify-editor/shadcn-theme <script>`.

## Theme Package (`packages/shadcn-theme/`)

All paths below are relative to `packages/shadcn-theme/`. **Storybook is the primary development and visual-testing environment for the theme — there are no unit tests here.**

Package-local scripts:

```bash
pnpm dev                   # Vite dev server (uses mock kcContext)
pnpm storybook             # Storybook on port 6006
pnpm build                 # tsc -b type-check + Vite build
pnpm build-keycloak-theme  # Full build → .jar in dist_keycloak/
pnpm build-storybook       # Static Storybook → storybook-static/
pnpm lint                  # Oxlint (.oxlintrc.json)
pnpm fmt                   # oxfmt (write)
pnpm emails:preview        # Preview email templates
pnpm emails:check          # Validate email templates
```

After adding Keycloak env vars or pages, regenerate the auto-generated file:

```bash
pnpm -F @keycloakify-editor/shadcn-theme exec keycloakify update-kc-gen
```

`postinstall` automatically runs `keycloakify sync-extensions` — no manual step after `pnpm install`.

### Public exports

`package.json` `exports` (`./preview`, `./theme`, `./email`, `./email-preview`, `./account-preview`) exist for the upstream editor. Nothing in this fork uses them; they are kept so upstream changes merge cleanly.

### Architecture

**Entry points:**

- `src/main.tsx` — browser dev entry (mock `kcContext`)
- `src/main-kc.tsx` — production Keycloak entry (reads `window.kcContext`)
- `src/main-kc.dev.tsx` — Keycloak dev entry with HMR
- `src/kc.gen.tsx` — **auto-generated** by `keycloakify update-kc-gen` (exports `KcEnvName`, `ThemeName`, `KcPage`, `kcEnvDefaults`). Do not edit.

**Login theme (`src/login/`)** — provider tree in `KcPage.tsx`:

```
KcContextProvider → I18nProvider → KcClsxProvider (doUseDefaultCss: false) → ColorSchemeProvider → PageIndex
```

- **Page routing** (`pages/PageIndex.tsx`): switch on `kcContext.pageId` (e.g. `"login.ftl"`) to lazy-loaded pages. Each page is `pages/{page-name}/` with an `index.ts` barrel, `Page.tsx`, optional `Page.stories.tsx`. Each `Page.tsx` calls `assert(kcContext.pageId === "...")` then renders `<Template>`.
- **Template system** (`components/Template/`): `Template.tsx` reads `kcContext.properties.SHADCN_THEME_LAYOUT` and renders one of `layouts/`: `TwoColumnLayout`, `CenteredCardLayout`, `ImageAsideLayout`. `theme/useApplyThemePreset.ts` writes CSS custom properties to `:root` at runtime from `SHADCN_THEME_PRIMARY`/`_BASE`/`_RADIUS`/`_FONT` (using the resolvers in `theme/ThemeUtils.ts`). OKLCH tokens live in `theme/Presets.ts`, split into `basePalettes` (neutral surfaces) and `primaryPresets` (primary accent), layered together; their value types are in `theme/ThemeTypes.ts`. **Every `SHADCN_*` env var and its default is declared once in `src/kc-env.ts`** (`KC_ENV_DEFAULTS`): `vite.config.ts` passes the derived `kcEnvironmentVariables` to Keycloakify, which regenerates `kc.gen.tsx` from it on every Vite start/build; the login theme, email theme and editor read defaults from the same object. Never hand-edit `kc.gen.tsx` or duplicate a default elsewhere.
- **Context extension** (`KcContext.ts`): adds `properties: Record<KcEnvName, string>` (typed env vars), `darkMode?: boolean`, `client.baseUrl`.
- **i18n** (`i18n.ts`): `i18nBuilder` from `@keycloakify/login-ui/i18n`, custom keys across 30 locales. Add keys via `.withCustomTranslations({...})`.
- **Asset URLs** (`src/lib/resolveAssetUrl.ts`): handles the `%BASE_URL%/filename` pattern for self-hosted assets in `public/`.
- **Style injection** (`styleLevelCustomization.tsx`): sets `doUseDefaultCss: false`, wraps children in `ColorSchemeProvider`, imports `./index.css` (Tailwind entry).
- **Color scheme** (`src/lib/colorScheme.ts`): one `window.colorSchemeApi` per page, shared by the login and account themes. Precedence: realm `darkMode === false` → `?color-scheme=` URL param (kept in sessionStorage for the tab) → user's choice (localStorage `color-scheme`, written only by `setColorScheme`) → `system` (follows the OS live). `public/keycloak-theme/{login,account}/early-color-scheme.js` are plain-JS copies that create the API before first paint on real Keycloak pages; keep all three in sync by hand. `ColorSchemeProvider` reads it with `useSyncExternalStore`; `useColorScheme()` is the hook.
- **Password-confirm toggle** (`components/UserProfileFormFields/DO_MAKE_USER_CONFIRM_PASSWORD.ts`): single boolean controlling whether registration requires re-entering the password.

**Email templates (`src/email/`)** — `jsx-email`, compiled during `build-keycloak-theme` via the `keycloakify-emails` Vite plugin's `postBuild` hook. Email i18n is a **separate system** from login i18n: `src/email/i18n.ts` uses `i18next`/`react-i18next` with JSON in `src/email/locales/{locale}/translation.json`.

**Shared components** (`src/components/`): shadcn/ui components + `ColorSchemeProvider` (React view of the color scheme API).

**Storybook** (`.storybook/`): `preview.ts` injects a global decorator mirroring all Keycloak env vars as toolbar controls. Stories take `kcContext` as a prop, mocked via `src/login/mocks/getKcContextMock.ts`.

### Environment variables (`SHADCN_THEME_*`)

Valid values (defaults declared in `src/kc-env.ts`; the full list is `KC_ENV_DEFAULTS`):

| Var                           | Valid values                                                                                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SHADCN_THEME_LAYOUT`         | `two-column` (default) · `centered-card` · `image-aside`                                                                                                                           |
| `SHADCN_THEME_PRIMARY`        | `neutral` · `amber` · `blue` · `cyan` · `emerald` · `fuchsia` · `green` · `indigo` · `lime` · `orange` · `pink` · `purple` · `red` · `rose` · `sky` · `teal` · `violet` · `yellow` |
| `SHADCN_THEME_BASE`           | `neutral` · `stone` · `zinc` · `mauve` · `olive` · `mist` · `taupe`                                                                                                                |
| `SHADCN_THEME_RADIUS`         | `default` · `none` · `small` · `medium` · `large`                                                                                                                                  |
| `SHADCN_THEME_FONT`           | `inter` · `geist` (default) · `manrope` · `figtree` · `source-sans-3` · `ibm-plex-sans` · `lora` · `playfair-display` · `jetbrains-mono`                                           |
| `SHADCN_THEME_LOGO_URL` | URL or `%BASE_URL%/filename` for light-mode logo                                                                                                                                   |
| `SHADCN_THEME_LOGO_DARK_URL`  | URL or `%BASE_URL%/filename` for dark-mode logo (optional; falls back to `SHADCN_THEME_LOGO_URL`)                                                                                  |
| `SHADCN_THEME_ASIDE_IMAGE_URL` | URL or `%BASE_URL%/filename` for aside image (image-aside layout)                                                                                                                  |
| `SHADCN_THEME_SHOW_PLACEHOLDER`    | `true` · `false` (default)                                                                                                                                                         |

### Adding a new page

1. Create `src/login/pages/{page-name}/Page.tsx` with `assert(kcContext.pageId === "...")` and a `<Template>` wrapper.
2. Create `src/login/pages/{page-name}/index.ts` re-exporting the page.
3. Add a lazy import + `case` to `PageIndex.tsx`.
4. Optionally add `Page.stories.tsx`.

**Extension pages** (pages a Keycloak server extension renders, not base Keycloak — currently the Phase Two magic-link pages `otp-form`, `view-email`, `view-email-continuation`, `email-confirmation`, `email-confirmation-error`) also need: their extra context fields in `KcContextExtensionPerPage` (`KcContext.ts`), mock values in `mocks/getKcContextMock.ts`, and any missing message keys in `i18n.ts`. Keycloakify emits the `.ftl` automatically from the page id.

### Adding a new env var

1. Add it (with its default) to `KC_ENV_DEFAULTS` in `src/kc-env.ts` — the single source; `vite.config.ts` derives `kcEnvironmentVariables` from it.
2. Start Vite or run `pnpm -F @keycloakify-editor/shadcn-theme exec keycloakify update-kc-gen` to regenerate `src/kc.gen.tsx`.
3. Access it via `kcContext.properties.YOUR_VAR_NAME` (typed automatically).

### Adding an email translation key

Add the key/value to `src/email/locales/{locale}/translation.json` for each locale, then reference it via the `i18next` `t()` from `src/email/i18n.ts`.

## Gotchas

- **Auto-generated, never hand-edit:** `packages/shadcn-theme/src/kc.gen.tsx`.
