import type { ThemeContribution, ThemeTokens } from "@gang-of-beads/pi-web-plugin-api/plugin-api";

/**
 * Themes declared in PI WEB's own settings instead of in this plugin.
 *
 * A theme is 40+ tokens, so nobody writes them by hand. Every custom theme
 * names a built-in `base` and overrides only the tokens it changes; the merge
 * happens here so the result is a complete palette.
 *
 * The input is user data, so it fails closed per theme: one bad entry is
 * reported and skipped, never silently half-applied, and never at the cost of
 * the themes around it.
 */

/**
 * Ids are namespaced so a custom theme can never shadow a built-in one.
 *
 * A hyphen, not a colon: a local contribution id is `^[a-z][a-z0-9.-]*$`, and one
 * invalid id refuses the whole plugin activation, not just that theme.
 */
export const CUSTOM_THEME_PREFIX = "custom-";

/** Each theme is a full palette in the appearance menu; more than this is a wall. */
export const MAX_CUSTOM_THEMES = 24;

const ID = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/u;
const TOKEN = /^--pi-[a-z0-9-]+$/u;
const COLOR = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|rgba|hsl|hsla)\([0-9a-z%.,\s/+-]+\)|var\(--pi-[a-z0-9-]+\))$/iu;

export interface CustomThemeInput {
  id?: unknown;
  name?: unknown;
  description?: unknown;
  colorScheme?: unknown;
  base?: unknown;
  tokens?: unknown;
}

export interface CustomThemeResult {
  themes: ThemeContribution[];
  /** One line per rejected theme, in input order, and never empty on purpose. */
  problems: string[];
  /** Entries beyond {@link MAX_CUSTOM_THEMES}, accepted but not contributed. */
  dropped: number;
}

/**
 * Turn `settings.themes` into contributions.
 *
 * `builtin` is the pack's own contributions by id: it supplies both the merge
 * base and the token names, so a misspelled token is a reported problem rather
 * than a variable the browser ignores.
 */
export function parseCustomThemes(value: unknown, builtin: ReadonlyMap<string, ThemeContribution>): CustomThemeResult {
  const problems: string[] = [];
  const themes: ThemeContribution[] = [];
  if (value === undefined) return { themes, problems, dropped: 0 };
  if (!Array.isArray(value)) {
    return { themes, problems: ["`themes` must be an array of theme objects"], dropped: 0 };
  }

  const seen = new Set<string>();
  let dropped = 0;
  value.forEach((raw, index) => {
    const where = `themes[${String(index)}]`;
    const parsed = parseOne(raw, builtin, seen, where);
    if (typeof parsed === "string") {
      problems.push(`${where}: ${parsed}`);
      return;
    }
    if (themes.length >= MAX_CUSTOM_THEMES) {
      dropped += 1;
      return;
    }
    themes.push(parsed);
  });

  if (dropped > 0) problems.push(`${String(dropped)} more theme(s) than the limit of ${String(MAX_CUSTOM_THEMES)} were ignored`);
  return { themes, problems, dropped };
}

function parseOne(
  raw: unknown,
  builtin: ReadonlyMap<string, ThemeContribution>,
  seen: Set<string>,
  where: string,
): ThemeContribution | string {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return "not an object";
  const input = raw as CustomThemeInput;

  const id = input.id;
  if (typeof id !== "string" || !ID.test(id)) return "`id` must be lowercase letters, digits and hyphens (max 40)";
  if (seen.has(id)) return `duplicate id "${id}"`;
  if (builtin.has(`${CUSTOM_THEME_PREFIX}${id}`)) return `duplicate id "${id}"`;

  const name = input.name;
  if (typeof name !== "string" || name.trim() === "" || name.length > 60) return "`name` must be 1-60 characters";

  const colorScheme = input.colorScheme;
  if (colorScheme !== "dark" && colorScheme !== "light") return '`colorScheme` must be "dark" or "light"';

  const baseId = input.base === undefined ? `pi-web-${colorScheme}` : input.base;
  if (typeof baseId !== "string") return "`base` must be a built-in theme id";
  const base = builtin.get(baseId);
  if (base === undefined) return `\`base\` "${baseId}" is not a built-in theme`;

  let description: string | undefined;
  if (input.description !== undefined) {
    if (typeof input.description !== "string" || input.description.length > 120) return "`description` must be at most 120 characters";
    description = input.description;
  }

  const tokens = { ...base.tokens } as Record<string, string>;
  if (input.tokens !== undefined) {
    if (typeof input.tokens !== "object" || input.tokens === null || Array.isArray(input.tokens))
      return "`tokens` must be an object of CSS custom properties";
    for (const [token, color] of Object.entries(input.tokens as Record<string, unknown>)) {
      if (!TOKEN.test(token)) return `"${token}" is not a --pi-* token`;
      if (!(token in base.tokens)) return `"${token}" is not a token of base "${baseId}"`;
      if (typeof color !== "string" || color.length > 60 || !COLOR.test(color.trim()))
        return `"${token}" is not a CSS colour`;
      tokens[token] = color.trim();
    }
  }

  seen.add(id);
  const id_ = `${CUSTOM_THEME_PREFIX}${id}`;
  const order = 1000 + seen.size;
  const theme: ThemeContribution = {
    id: id_,
    name: name.trim(),
    colorScheme,
    order,
    tokens: tokens as ThemeTokens,
  };
  if (description !== undefined) theme.description = description;
  void where;
  return theme;
}
