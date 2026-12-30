# OpenCloud Good News theme

A Keycloak theme for [OpenCloud](https://opencloud.eu). The login page shows news from
[goodnews.eu](https://goodnews.eu/) next to the form, plus an optional notice and a line saying whether
OpenCloud is reachable. All other sign-in pages, the account console and the emails use the same OpenCloud
look, without the news.

![Login page with the sign-in form on the left and news from goodnews.eu on the right](./docs/screenshots/login-light.png)

| Dark mode                                                     | Other sign-in pages                                                                                        |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ![Login page in dark mode](./docs/screenshots/login-dark.png) | ![Password reset page with a plain OpenCloud panel instead of news](./docs/screenshots/reset-password.png) |

The article pictures in these screenshots are placeholders. The login page shows the real ones.

This is a fork of [keycloakify-editor](https://github.com/Oussemasahbeni/keycloakify-editor)
by Oussema Sahbeni. For the repository layout, development commands and Storybook, see the
[upstream README](https://github.com/Oussemasahbeni/keycloakify-editor/blob/main/README.md).

## Build

You need Node 22 or newer, [pnpm](https://pnpm.io/) 12, Java and Maven (on macOS, `brew install maven` brings in Java).

```bash
git clone https://github.com/micbar/opencloud-goodnews-theme.git
cd opencloud-goodnews-theme
pnpm install
pnpm theme:build-keycloak-theme
```

The result is `packages/shadcn-theme/dist_keycloak/opencloud-goodnews.jar`. It needs Keycloak 26 or newer.

This fork contains only the Keycloak theme. The visual editor lives upstream, and exporting the theme through it
would bring back the stock look.

## Install (opencloud-compose)

1. Copy `deploy/login-extras.yml` and `deploy/config/` into your `opencloud-compose` directory.
2. Copy `opencloud-goodnews.jar` into its `providers/` directory. Create the directory if it doesn't exist.
3. In `.env`, append `:login-extras.yml` to `COMPOSE_FILE`.
4. Run `docker compose up -d`.
5. In Keycloak, open your realm > Realm settings > Themes and set Login theme, Account theme and Email theme
   to `opencloud-goodnews`. To undo it, pick the previous themes again.

Check the feed: `curl -I https://<keycloak-domain>/login-extras/news.xml` should return 200.

`login-extras` is a small nginx proxy on the Keycloak domain. It fetches the feed, so visitors' browsers don't
contact goodnews.eu until someone opens an article. The proxy caches the feed for 15 minutes and browsers for
10, so new articles take a while to appear.

goodnews.eu has a German and an English edition. Visitors who use the login page in German get the German news,
everyone else the English one. If the English news can't be loaded, the German news appears instead.

The feed has no pictures, so the proxy also asks goodnews.eu's public WordPress API which picture belongs to each
article, and serves the pictures itself. If that fails, the news appears without pictures.

When updating from an earlier version, also replace `config/login-extras/nginx.conf` and run
`docker compose restart login-extras`. With the old file the news still works, but only in German, and without pictures if you update from 250005.1.0.

## Post a notice

Edit `config/login-extras/notice.json` in your `opencloud-compose` directory. It applies on the next page load.
An empty text hides it.

```json
{
  "level": "warning",
  "text": {
    "de": "Wartung am Samstag, 22 bis 23 Uhr.",
    "en": "Maintenance on Saturday, 10 to 11 pm."
  },
  "link": "https://status.example.org/",
  "from": "2027-01-09T08:00:00+01:00",
  "until": "2027-01-09T23:00:00+01:00"
}
```

`level` is `info`, `warning` or `error`. Only `text` is required.

## Settings

Set these as environment variables on the `keycloak` service.

| Variable                       | Default                             | Effect                                                                         |
| ------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------ |
| `SHADCN_THEME_WELCOME_MESSAGE` | empty                               | Replaces the line under "Willkommen zurück" (one text for all languages)       |
| `LOGIN_NEWS_FEED_URL`          | `/login-extras/news.xml`            | Address the browser loads the feed from                                        |
| `LOGIN_NEWS_IMAGES_URL`        | `/login-extras/news-images.json`    | List of article pictures. The pictures load from `news-images/` next to it     |
| `LOGIN_NEWS_SITE_URL`          | `https://goodnews.eu/`              | Credited site. Only https links to this host are shown                         |
| `LOGIN_NEWS_FEED_URL_EN`       | `/login-extras/en/news.xml`         | The same for the English edition. Empty shows the news above in every language |
| `LOGIN_NEWS_IMAGES_URL_EN`     | `/login-extras/en/news-images.json` | Article pictures of the English edition                                        |
| `LOGIN_NEWS_SITE_URL_EN`       | `https://goodnews.eu/en/`           | Credited site of the English edition                                           |
| `LOGIN_NOTICE_URL`             | `/login-extras/notice.json`         | Address of the notice                                                          |
| `LOGIN_STATUS_URL`             | `/login-extras/status`              | Address of the OpenCloud check                                                 |

To use another news source, set `LOGIN_NEWS_FEED_URL_EN` to empty unless that source has an English edition, change the feed address in `config/login-extras/nginx.conf` and set
`LOGIN_NEWS_SITE_URL` to match. Pictures only work if that site also runs WordPress: change its address in the two
`news-images` blocks as well. Pointing `LOGIN_NEWS_FEED_URL` straight at another site would expose visitors'
IP addresses to it.

`SHADCN_THEME_PRIMARY` and `SHADCN_THEME_BASE` set the colors, and `SHADCN_THEME_LAYOUT` the layout (all
`opencloud`). The layout setting doesn't affect the main login page, which always shows the news layout. The
[theme README](./packages/shadcn-theme/README.md) describes the other `SHADCN_*` settings, but this fork changes
some defaults: see [`kc-env.ts`](./packages/shadcn-theme/src/kc-env.ts).

## License

[MIT](./LICENSE) © Oussema Sahbeni
