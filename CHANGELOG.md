# Changelog

## Unreleased

- A **Themes** page for a page that has no Settings, Appearance: under a frontend from a plugin (PI WEB's frontend runtime), **Go to → Themes** lists every theme on offer with a sample, marks the chosen one and the one in use, has **Follow the system**, and ends with the Custom themes report. It asks PI WEB to choose (`context.appearance`), so the choice is the one PI WEB's own Settings shows, kept in the same place. Under PI WEB's own frontend nothing changes and the page is not offered.

## 0.2.1

- Fix the custom theme id: a local contribution id may not contain `:`, so `custom:<id>` failed the host's check and took the whole plugin down with it (no themes at all, and no error the user could see). Custom ids are now `custom-<id>`; a test pins every produced id against the host's local-id pattern.
- The Custom themes section is its own entry under Settings, not a subsection of PI WEB plugins.

## 0.2.0

- Custom themes declared in settings: `plugins.themes.settings.themes` takes `{ id, name, colorScheme, base, tokens }` entries, merges each over a built-in base and contributes the result. `id`, `name`, `colorScheme`, `base` and every token are validated entry by entry; a bad theme is reported and dropped instead of half-applied, and at most 24 are used.
- A **Custom themes** section in Settings says what was applied and why anything was skipped, so a typo does not need devtools.
- Contributions are fixed per page load, so editing settings takes a reload; the section says so.

## 0.1.2

- Require plugin API alpha.10.
- The README no longer claims the pack bundles Lit; it does not, only the tests import it.

## 0.1.1

- Add the Pro pair (Pro and Pro Light), the flat mono look PI WEB used to ship as its built-in appearance, with its fonts, radii and surfaces unchanged.
- PI WEB releases that ship Material as their built-in appearance hide this pack's Material entries and move a saved Material choice to the built-in one, so Material is listed once. Older PI WEB releases ignore the new `replacedBy` field and keep using the pack's Material themes.

## 0.1.0

- First release. The theme pack moves out of PI WEB's bundled plugins into this package, which PI WEB 2.202609.0 or later loads through the plugin contract; the plugin id stays `themes`.
- Pairs that follow the system light/dark setting: PI WEB, Clay and the new Material pair (M3-flavoured, with its own Roboto-style faces and 4/8/12/16/20 radius ladder). Single themes: PI WEB Classic, Night, Paper, High Contrast.
- Every theme maps onto the semantic surface ladder (canvas, panel, card, raised, pressed), so message cards, dialogs and popovers step visibly instead of sharing one surface.
- Every theme names the label colour on its accent fill (`--pi-on-accent`) at 4.9:1 or better; PI WEB Dark's primary buttons measured 3.74:1 when the label borrowed the background colour.
- Every theme pins the shape it was designed with (its font stacks and radius scale), so it keeps its look on PI WEB's flat mono default.
- Published to npm: install with `pi install npm:@gang-of-beads/pi-web-themes`.
