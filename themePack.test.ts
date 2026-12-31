import { html, svg } from "lit";
import { describe, expect, it } from "vitest";
import themePackPlugin from "./pi-web-plugin.js";

const contributions = themePackPlugin.activate({
  apiVersion: 2,
  pluginId: "themes",
  runtimePluginId: "themes",
  html,
  svg,
}).contributions;

describe("the bundled theme pack", () => {
  it("contributes the themes the app ships with, in order", () => {
    expect((contributions.themes ?? []).map((theme) => ({ id: theme.id, colorScheme: theme.colorScheme }))).toEqual([
      { id: "pi-web-dark", colorScheme: "dark" },
      { id: "pi-web-light", colorScheme: "light" },
      { id: "classic", colorScheme: "dark" },
      { id: "high-contrast", colorScheme: "dark" },
      { id: "night", colorScheme: "dark" },
      { id: "paper", colorScheme: "light" },
      { id: "clay-soft", colorScheme: "dark" },
      { id: "clay-paper", colorScheme: "light" },
      { id: "material-dark", colorScheme: "dark" },
      { id: "material-light", colorScheme: "light" },
      { id: "pro-dark", colorScheme: "dark" },
      { id: "pro-light", colorScheme: "light" },
      { id: "slate", colorScheme: "dark" },
    ]);
  });

  it("pairs the light and dark halves that follow the system preference", () => {
    expect((contributions.themePairs ?? []).map((pair) => ({ id: pair.id, light: pair.light, dark: pair.dark }))).toEqual([
      { id: "pi-web", light: "pi-web-light", dark: "pi-web-dark" },
      { id: "clay", light: "clay-paper", dark: "clay-soft" },
      { id: "material", light: "material-light", dark: "material-dark" },
      { id: "pro", light: "pro-light", dark: "pro-dark" },
    ]);
  });
});

describe("custom themes in settings", () => {
  const activate = (settings?: Record<string, unknown>) =>
    themePackPlugin.activate({ apiVersion: 2, pluginId: "themes", runtimePluginId: "themes", html, svg, settings }).contributions;

  const sectionText = (settings?: Record<string, unknown>): string => {
    const section = (activate(settings).settingsSections ?? [])[0];
    const rendered = section.render({} as never) as unknown as { strings: string[]; values: unknown[] };
    // The tag leaves interpolations out of `strings`; a nested template result renders to its own strings.
    const flat = rendered.values.map((value) => (typeof value === "string" ? value : JSON.stringify(value))).join(" ");
    return `${rendered.strings.join(" ")} ${flat}`.replace(/\s+/gu, " ");
  };

  it("adds nothing and says so when unconfigured", () => {
    const contributions = activate();
    expect((contributions.themes ?? []).map((theme) => theme.id)).not.toContain("custom-");
    expect(sectionText()).toMatch(/No custom themes/u);
  });

  it("applies a valid theme and reports a rejected one", () => {
    const settings = {
      themes: [
        { id: "moss", name: "Moss", colorScheme: "dark", tokens: { "--pi-bg": "#101a12" } },
        { id: "Bad Id", name: "Broken", colorScheme: "dark" },
      ],
    };
    const contributions = activate(settings);
    expect((contributions.themes ?? []).at(-1)?.id).toBe("custom-moss");
    const text = sectionText(settings);
    expect(text).toContain("1 custom theme(s) applied: Moss");
    expect(text).toContain("themes[1]:");
  });
});
