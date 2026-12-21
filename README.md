# pi-web-themes

A theme pack for [PI WEB](https://github.com/Gang-of-Beads/pi-web). It adds more looks to **Settings → Appearance**, each built from PI WEB's theme tokens through the plugin contract:

| Pair (follows the system light/dark setting) | Light | Dark |
|---|---|---|
| PI WEB | PI WEB Light | PI WEB Dark |
| Clay | Clay Paper | Clay |
| Material | Material Light | Material Dark |
| Pro | Pro Light | Pro |

Single themes: PI WEB Classic, Night, Paper, High Contrast.

Pro is the flat mono look PI WEB used to ship as its built-in appearance. On PI WEB releases whose built-in appearance is Material, the pack's Material entries give way to the built-in ones, so Material is listed once.

Every theme sets the same tokens as PI WEB's own themes, so text, borders, status colours and the label colour on accent fills keep their contrast. `contrast.test.ts` checks it.

## Custom themes

Your own themes live in PI WEB's settings, not in this package. Add them to `pi-web.json` under the plugin, give a built-in theme as `base`, and override only what you want changed:

```json
{
  "plugins": {
    "themes": {
      "settings": {
        "themes": [
          {
            "id": "moss",
            "name": "Moss",
            "colorScheme": "dark",
            "base": "pi-web-dark",
            "tokens": { "--pi-bg": "#101a12", "--pi-accent": "#7fd48a" }
          }
        ]
      }
    }
  }
}
```

`base` defaults to `pi-web-<colorScheme>`. Reload the page after editing: contributions are fixed per page load. **Settings → Custom themes** lists what was applied and why anything was skipped — a bad theme is reported and dropped, its neighbours stay.

Rules, all enforced entry by entry: `id` is lowercase letters, digits and hyphens (max 40, namespaced `custom-<id>`), `name` is 1-60 characters, `colorScheme` is `dark` or `light`, `base` is a theme this package ships, and each token is a `--pi-*` token that its base already defines, with a CSS colour for a value. At most 24 custom themes are used.

## Under another frontend

PI WEB lets a plugin bring a frontend that draws the whole page in place of PI WEB's own. PI WEB paints your theme under every frontend, but such a page has no **Settings → Appearance** to choose it in. The pack then brings the choice itself, as a page every frontend is handed: **Themes**. It lists every theme on offer (PI WEB's own two and every plugin's) with a sample of its colours, marks the one you chose and the one in use, has **Follow the system** for the light and dark halves of a pair, and ends with the Custom themes report. A choice made there is the same choice PI WEB's own Settings shows: the page asks PI WEB to choose (`context.appearance`) and keeps nothing itself. Where **Same theme on every device** is on, the page says that the choice is made for every browser.

The page is offered only where PI WEB says that nothing presents themes (`context.presents`). Under PI WEB's own frontend, and on a PI WEB from before that, nothing changes.

## Install

```sh
pi install npm:@gang-of-beads/pi-web-themes
```

To follow `main` instead of releases, install `git:github.com/Gang-of-Beads/pi-web-themes`. It needs PI WEB 2.202609.0 or later; earlier releases bundle their own copy of this plugin.

Then reload the PI WEB page and pick a theme in **Settings → Appearance**. The plugin is browser-only: no session daemon restart is needed. To turn it off, use **Settings → PI WEB plugins** (plugin id `themes`).

For local development, link the folder into PI WEB's local plugin directory instead:

```bash
ln -s "$PWD" ~/.pi-web/plugins/themes
```

## Develop

```bash
npm install
npm run check
```

`npm run check` type-checks, runs the theme shape and contrast tests, and bundles `pi-web-plugin.ts` into `pi-web-plugin.js`, which the package ships. The bundle is committed so that a git install works without a build step, and the check fails when it is out of date.

## Releasing

Update `version` in `package.json` and `package-lock.json`, give `CHANGELOG.md` a section for it, commit, and push a matching `v<version>` tag. The release workflow checks the package, publishes it to npm, and creates the GitHub Release from that CHANGELOG section.

## License

MIT.
