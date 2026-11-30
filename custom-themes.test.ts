import { describe, expect, it } from "vitest";
import type { ThemeContribution } from "@gang-of-beads/pi-web-plugin-api/plugin-api";
import { MAX_CUSTOM_THEMES, parseCustomThemes } from "./custom-themes.js";

/**
 * Custom themes are user data from `pi-web.json`. These pin the two things that
 * matter: a valid theme becomes a complete palette on its base, and every way of
 * getting one wrong is reported instead of half-applied.
 */

const builtin = new Map<string, ThemeContribution>([
  ["pi-web-dark", { id: "pi-web-dark", name: "Dark", colorScheme: "dark", tokens: { "--pi-bg": "#000000", "--pi-text": "#ffffff", "--pi-accent": "#58a6ff" } as never }],
  ["pi-web-light", { id: "pi-web-light", name: "Light", colorScheme: "light", tokens: { "--pi-bg": "#ffffff", "--pi-text": "#000000", "--pi-accent": "#0969da" } as never }],
]);

const parse = (value: unknown) => parseCustomThemes(value, builtin);

describe("custom themes from settings", () => {
  it("merges over the base named by colorScheme and namespaces the id", () => {
    const result = parse([{ id: "moss", name: "Moss", colorScheme: "dark", tokens: { "--pi-bg": "#101a12" } }]);
    expect(result.problems).toEqual([]);
    expect(result.themes).toHaveLength(1);
    expect(result.themes[0]).toMatchObject({ id: "custom-moss", name: "Moss", colorScheme: "dark" });
    expect(result.themes[0].tokens).toMatchObject({ "--pi-bg": "#101a12", "--pi-text": "#ffffff", "--pi-accent": "#58a6ff" });
  });

  it("takes an explicit base and keeps the pack's order behind the built-ins", () => {
    const result = parse([{ id: "warm", name: "Warm", colorScheme: "light", base: "pi-web-dark", tokens: { "--pi-accent": "rgb(255 200 0)" } }]);
    expect(result.problems).toEqual([]);
    expect(result.themes[0].tokens["--pi-bg"]).toBe("#000000");
    expect(result.themes[0].tokens["--pi-accent"]).toBe("rgb(255 200 0)");
    expect(result.themes[0].order).toBeGreaterThan(100);
  });

  it("reports each bad entry and keeps the good ones", () => {
    const result = parse([
      { id: "good", name: "Good", colorScheme: "dark" },
      { id: "BAD", name: "Upper", colorScheme: "dark" },
      { id: "good", name: "Twin", colorScheme: "dark" },
      { name: "No id", colorScheme: "dark" },
      { id: "no-name", colorScheme: "dark" },
      { id: "no-scheme", name: "No scheme" },
      { id: "bad-base", name: "Base", colorScheme: "dark", base: "nope" },
      { id: "bad-token", name: "Token", colorScheme: "dark", tokens: { "--pi-nope": "#fff" } },
      { id: "bad-color", name: "Colour", colorScheme: "dark", tokens: { "--pi-bg": "blurple" } },
      { id: "bad-shape", name: "Shape", colorScheme: "dark", tokens: ["--pi-bg"] },
      "not an object",
    ]);
    expect(result.themes.map((theme) => theme.id)).toEqual(["custom-good"]);
    expect(result.problems).toHaveLength(10);
    expect(result.problems[0]).toMatch(/lowercase/u);
    expect(result.problems[1]).toMatch(/duplicate/u);
    expect(result.problems[5]).toMatch(/not a built-in/u);
    expect(result.problems[6]).toMatch(/not a token of base/u);
    expect(result.problems[7]).toMatch(/not a CSS colour/u);
    expect(result.problems[8]).toMatch(/must be an object/u);
  });

  it("gives every theme an id the host accepts as a local contribution id", () => {
    const result = parse([
      { id: "moss", name: "Moss", colorScheme: "dark" },
      { id: "a", name: "Short", colorScheme: "light" },
      { id: "very-long-name-with-many-parts-0123456", name: "Long", colorScheme: "dark" },
    ]);
    expect(result.problems).toEqual([]);
    for (const theme of result.themes) expect(theme.id).toMatch(/^[a-z][a-z0-9.-]*$/u);
  });

  it("rejects a non-array value without losing the pack", () => {
    expect(parse({ moss: {} }).problems).toEqual(["`themes` must be an array of theme objects"]);
    expect(parse(undefined).problems).toEqual([]);
  });

  it("caps how many are contributed and says how many were dropped", () => {
    const many = Array.from({ length: MAX_CUSTOM_THEMES + 3 }, (_, index) => ({ id: `t${String(index)}`, name: `T${String(index)}`, colorScheme: "dark" }));
    const result = parse(many);
    expect(result.themes).toHaveLength(MAX_CUSTOM_THEMES);
    expect(result.dropped).toBe(3);
    expect(result.problems.at(-1)).toMatch(/limit of 24/u);
  });
});
