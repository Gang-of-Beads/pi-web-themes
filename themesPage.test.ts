import { html, svg } from "lit";
import { describe, expect, it, vi } from "vitest";
import themePackPlugin from "./pi-web-plugin.js";
import { pageAppearanceOf, pagePresents, themesPageModel, type PageAppearance, type PageAppearanceSnapshot } from "./themesPage.js";

const tokens = { "--pi-bg": "#000", "--pi-surface": "#111", "--pi-border": "#222", "--pi-text": "#eee", "--pi-muted": "#999", "--pi-accent": "#0af", "--pi-danger": "#f00" };
const themes: PageAppearanceSnapshot["themes"] = [
  { id: "core:material-dark", name: "Material Dark (native)", colorScheme: "dark", tokens },
  { id: "themes:clay-soft", name: "Clay", description: "Warm ink and clay.", colorScheme: "dark", partnerThemeId: "themes:clay-paper", tokens },
  { id: "themes:clay-paper", name: "Clay Paper", colorScheme: "light", partnerThemeId: "themes:clay-soft", tokens },
  { id: "themes:night", name: "Night", colorScheme: "dark", tokens: { "--pi-bg": "#14110e" } },
];
const snapshot = (over: Partial<PageAppearanceSnapshot>): PageAppearanceSnapshot => ({ themes, chosenThemeId: "themes:night", appliedThemeId: "themes:night", followsSystem: false, sharedAcrossBrowsers: false, ...over });

describe("the Themes page", () => {
  it("draws a card for every theme on offer and marks the chosen one", () => {
    const model = themesPageModel(snapshot({}));
    expect(model.cards.map((card) => [card.name, card.line, card.chosen])).toEqual([
      ["Material Dark (native)", "Dark", false],
      ["Clay", "Dark", false],
      ["Clay Paper", "Light", false],
      ["Night", "Dark · chosen", true],
    ]);
    expect(model.cards[1]?.description).toBe("Warm ink and clay.");
    expect(model.missingLine).toBeUndefined();
    expect(model.sharedLine).toBeUndefined();
  });

  it("samples a card with the theme's own tokens, leaving out the ones it does not set", () => {
    const model = themesPageModel(snapshot({}));
    expect(model.cards[0]?.sample).toBe("--sample-bg: #000; --sample-surface: #111; --sample-border: #222; --sample-text: #eee; --sample-muted: #999; --sample-accent: #0af");
    expect(model.cards[3]?.sample).toBe("--sample-bg: #14110e");
  });

  it("says which card is chosen and which is in use when following the system shows the partner", () => {
    const model = themesPageModel(snapshot({ chosenThemeId: "themes:clay-paper", appliedThemeId: "themes:clay-soft", followsSystem: true }));
    expect(model.cards.find((card) => card.id === "themes:clay-paper")?.line).toBe("Light · chosen, but following your system");
    expect(model.cards.find((card) => card.id === "themes:clay-soft")?.line).toBe("Dark · in use");
    expect(model.followLine).toBe("On: Clay Paper and Clay follow the system's light and dark.");
  });

  it("says that following the system does nothing for a theme without a pair", () => {
    expect(themesPageModel(snapshot({ followsSystem: true })).followLine).toBe("On, but the chosen theme has no light and dark pair, so it stays as it is.");
    expect(themesPageModel(snapshot({})).followLine).toBe("Switches between the light and dark themes of the pair you chose.");
  });

  it("says when the choice is every browser's, and when the chosen theme is not loaded", () => {
    expect(themesPageModel(snapshot({ sharedAcrossBrowsers: true })).sharedLine).toContain("every browser");
    expect(themesPageModel(snapshot({ sharedAcrossBrowsers: undefined })).sharedLine).toBeUndefined();
    const missing = themesPageModel(snapshot({ chosenThemeId: "other:gone", appliedThemeId: "core:material-dark" }));
    expect(missing.missingLine).toContain("other:gone");
    expect(missing.cards.find((card) => card.inUse)?.line).toBe("Dark · in use");
  });
});

describe("where the pack offers the page", () => {
  const appearance = (): PageAppearance => ({ read: () => snapshot({}), chooseTheme: vi.fn(() => true), followSystem: vi.fn(), onDidChange: vi.fn(() => () => undefined) });
  const activate = (host: Record<string, unknown>) => themePackPlugin.activate({ apiVersion: 2, pluginId: "themes", runtimePluginId: "themes", html, svg, ...host } as never);

  it("brings no page on a host that hands it no look to choose from", () => {
    expect(activate({}).contributions.globalPanels).toBeUndefined();
    expect(pageAppearanceOf({ appearance: { read: () => snapshot({}) } })).toBeUndefined();
  });

  it("offers the page only where the page presents no themes", () => {
    const page = (host: Record<string, unknown>) => activate({ appearance: appearance(), ...host }).contributions.globalPanels?.[0];
    expect(page({})).toMatchObject({ id: "themes", title: "Themes", scope: "fleet" });
    expect(page({})?.visible?.({} as never)).toBe(false);
    expect(page({ presents: () => true })?.visible?.({} as never)).toBe(false);
    expect(page({ presents: (kind: string) => kind !== "themes" })?.visible?.({} as never)).toBe(true);
    expect(pagePresents({ presents: (kind: string) => kind !== "themes" }, "settingsSections")).toBe(true);
  });

  it("follows the look while it is active and stops when it is disposed", () => {
    const stop = vi.fn();
    const look = { ...appearance(), onDidChange: vi.fn(() => stop) };
    const activation = activate({ appearance: look });
    expect(look.onDidChange).toHaveBeenCalledTimes(1);
    activation.dispose?.();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("still contributes its themes and its settings section everywhere", () => {
    const contributions = activate({ appearance: appearance(), presents: () => false }).contributions;
    expect(contributions.themes).toHaveLength(13);
    expect(contributions.settingsSections?.[0]?.id).toBe("custom-themes");
  });
});
