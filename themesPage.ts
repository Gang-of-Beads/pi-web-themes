import type { HtmlTemplateTag } from "@gang-of-beads/pi-web-plugin-api/plugin-api";

/**
 * The Themes page.
 *
 * PI WEB's own frontend offers the choice of theme in Settings, Appearance. A frontend from a
 * plugin draws the page without that Settings, so the pack's themes can be painted there (PI WEB
 * paints the reader's choice under every frontend) but nothing offers the choice, and PI WEB says
 * so (`context.presents("themes")`). The pack then brings the picker itself, as a page every
 * frontend is handed, over the look PI WEB keeps (`context.appearance`): the page only draws and
 * asks; the choice, its storage and the painting stay PI WEB's.
 */

/** The look of the page as PI WEB hands it to a plugin (`context.appearance`), declared here until the published plugin API carries it. */
export interface PageAppearance {
  read(): PageAppearanceSnapshot;
  chooseTheme(themeId: string): boolean;
  followSystem(follow: boolean): void;
  onDidChange(listener: () => void): () => void;
}

export interface PageAppearanceTheme {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly colorScheme: "dark" | "light";
  readonly partnerThemeId?: string;
  readonly tokens: Readonly<Record<string, string | undefined>>;
}

export interface PageAppearanceSnapshot {
  readonly themes: readonly PageAppearanceTheme[];
  readonly chosenThemeId: string;
  readonly appliedThemeId: string | undefined;
  readonly followsSystem: boolean;
  readonly sharedAcrossBrowsers: boolean | undefined;
}

const MEMBERS = ["read", "chooseTheme", "followSystem", "onDidChange"] as const;

/** `context.appearance` when the host has it whole; a host from before it has none. */
export function pageAppearanceOf(context: object): PageAppearance | undefined {
  const appearance: unknown = Reflect.get(context, "appearance");
  if (typeof appearance !== "object" || appearance === null) return undefined;
  return MEMBERS.every((member) => typeof Reflect.get(appearance, member) === "function") ? appearance as PageAppearance : undefined;
}

/** Whether the page presents contributions of a kind (`context.presents`); a host from before it draws every kind it knows. */
export function pagePresents(context: object, kind: string): boolean {
  const presents: unknown = Reflect.get(context, "presents");
  return typeof presents !== "function" || presents.call(context, kind) !== false;
}

/** The tokens a card's sample is drawn with, by the name the sample reads them under. */
const SAMPLE_TOKENS = ["--pi-bg", "--pi-surface", "--pi-border", "--pi-text", "--pi-muted", "--pi-accent"] as const;

export interface ThemeCard {
  readonly id: string;
  readonly name: string;
  /** "Dark" or "Light", then what the card is now: chosen, in use, or chosen while its partner is in use. */
  readonly line: string;
  readonly description: string | undefined;
  readonly chosen: boolean;
  readonly inUse: boolean;
  /** The sample's style: the theme's own tokens under `--sample-*` names. */
  readonly sample: string;
}

export interface ThemesPageModel {
  readonly cards: readonly ThemeCard[];
  readonly followsSystem: boolean;
  readonly followLine: string;
  /** Said when this PI WEB keeps one choice for every browser. */
  readonly sharedLine: string | undefined;
  /** Said when the chosen theme is not among those on offer: its plugin is not loaded. */
  readonly missingLine: string | undefined;
}

function cardLine(theme: PageAppearanceTheme, chosen: boolean, inUse: boolean): string {
  const scheme = theme.colorScheme === "light" ? "Light" : "Dark";
  if (chosen && inUse) return `${scheme} · chosen`;
  if (chosen) return `${scheme} · chosen, but following your system`;
  return inUse ? `${scheme} · in use` : scheme;
}

function followLine(snapshot: PageAppearanceSnapshot): string {
  if (!snapshot.followsSystem) return "Switches between the light and dark themes of the pair you chose.";
  const chosen = snapshot.themes.find((theme) => theme.id === snapshot.chosenThemeId);
  if (chosen === undefined || chosen.partnerThemeId === undefined) return "On, but the chosen theme has no light and dark pair, so it stays as it is.";
  const partner = snapshot.themes.find((theme) => theme.id === chosen.partnerThemeId);
  return partner === undefined ? "On. The chosen theme's partner is not loaded, so it stays as it is." : `On: ${chosen.name} and ${partner.name} follow the system's light and dark.`;
}

export function themesPageModel(snapshot: PageAppearanceSnapshot): ThemesPageModel {
  const cards = snapshot.themes.map((theme): ThemeCard => {
    const chosen = theme.id === snapshot.chosenThemeId;
    const inUse = theme.id === snapshot.appliedThemeId;
    return {
      id: theme.id,
      name: theme.name,
      line: cardLine(theme, chosen, inUse),
      description: theme.description,
      chosen,
      inUse,
      sample: SAMPLE_TOKENS.flatMap((token) => {
        const value = theme.tokens[token];
        return value === undefined ? [] : [`${token.replace("--pi-", "--sample-")}: ${value}`];
      }).join("; "),
    };
  });
  return {
    cards,
    followsSystem: snapshot.followsSystem,
    followLine: followLine(snapshot),
    sharedLine: snapshot.sharedAcrossBrowsers === true ? "This PI WEB keeps one theme for every browser that opens it: a choice made here is made for all of them." : undefined,
    missingLine: cards.some((card) => card.chosen) ? undefined : `The chosen theme (${snapshot.chosenThemeId}) is not loaded, so PI WEB's own look is shown. Choose another, or load its plugin again.`,
  };
}

export interface ThemesPageActions {
  readonly choose: (themeId: string) => void;
  readonly follow: (follow: boolean) => void;
}

const STYLES = `
  .pi-themes-page { display: grid; gap: var(--pi-space-6, 20px); box-sizing: border-box; padding: var(--pi-space-5, 16px); color: var(--pi-text); }
  .pi-themes-page p { margin: 0; overflow-wrap: anywhere; }
  .pi-themes-page .note { color: var(--pi-muted); font-size: 0.9em; }
  .pi-themes-page .follow { display: flex; align-items: center; gap: var(--pi-space-4, 12px); box-sizing: border-box; min-height: var(--pi-control-height-comfort, 36px); padding: var(--pi-space-3, 8px) var(--pi-space-4, 12px); border: 1px solid var(--pi-border); border-radius: var(--pi-radius-lg, 10px); background: var(--pi-surface); cursor: pointer; }
  .pi-themes-page .follow input { flex: 0 0 auto; margin: 0; accent-color: var(--pi-accent); }
  .pi-themes-page .follow span { display: grid; gap: 2px; min-width: 0; }
  .pi-themes-page .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--pi-space-4, 12px); }
  .pi-themes-page .card { display: grid; gap: var(--pi-space-2, 6px); box-sizing: border-box; min-width: 0; padding: var(--pi-space-4, 12px); border: 1px solid var(--pi-border); border-radius: var(--pi-radius-lg, 10px); background: var(--pi-surface); color: var(--pi-text); font: inherit; text-align: left; cursor: pointer; }
  .pi-themes-page .card:focus-visible { outline: 2px solid var(--pi-accent); outline-offset: 2px; }
  .pi-themes-page .card[aria-pressed="true"] { border-color: var(--pi-accent); box-shadow: 0 0 0 1px var(--pi-accent) inset; }
  .pi-themes-page .card .name { font-weight: var(--pi-weight-semibold, 600); overflow-wrap: anywhere; }
  .pi-themes-page .card .line, .pi-themes-page .card .description { color: var(--pi-muted); font-size: 0.85em; overflow-wrap: anywhere; }
  .pi-themes-page .sample { display: grid; align-content: center; gap: 6px; box-sizing: border-box; height: 56px; padding: 10px; border: 1px solid var(--sample-border, var(--pi-border)); border-radius: var(--pi-radius-md, 8px); background: var(--sample-bg, var(--pi-bg)); }
  .pi-themes-page .sample i { display: block; height: 4px; border-radius: 2px; background: var(--sample-text, var(--pi-text)); }
  .pi-themes-page .sample i:nth-child(1) { width: 70%; }
  .pi-themes-page .sample i:nth-child(2) { width: 44%; background: var(--sample-muted, var(--pi-muted)); }
  .pi-themes-page .sample i:nth-child(3) { width: 24%; background: var(--sample-accent, var(--pi-accent)); }
  @media (hover: hover) { .pi-themes-page .card:hover { border-color: var(--pi-accent); } }
  @media (pointer: coarse) { .pi-themes-page .follow { min-height: var(--pi-control-height-touch, 44px); } }
`;

/** The page, drawn with the host's template tag; `custom` is the pack's report on the themes declared in its settings. */
export function renderThemesPage(html: HtmlTemplateTag, model: ThemesPageModel, actions: ThemesPageActions, custom: unknown) {
  return html`<style>${STYLES}</style>
    <div class="pi-themes-page">
      <label class="follow">
        <input type="checkbox" .checked=${model.followsSystem} @change=${(event: Event) => { if (event.target instanceof HTMLInputElement) actions.follow(event.target.checked); }}>
        <span><strong>Follow the system</strong><span class="note">${model.followLine}</span></span>
      </label>
      ${model.sharedLine === undefined ? null : html`<p class="note">${model.sharedLine}</p>`}
      ${model.missingLine === undefined ? null : html`<p role="status">${model.missingLine}</p>`}
      <div class="grid">${model.cards.map((card) => html`
        <button type="button" class="card" aria-pressed=${card.chosen ? "true" : "false"} @click=${() => { actions.choose(card.id); }}>
          <span class="sample" aria-hidden="true" style=${card.sample}><i></i><i></i><i></i></span>
          <span class="name">${card.name}</span>
          <span class="line">${card.line}</span>
          ${card.description === undefined ? null : html`<span class="description">${card.description}</span>`}
        </button>`)}</div>
      <section><h2 style="margin: 0 0 var(--pi-space-3, 8px); font-size: 1em;">Custom themes</h2>${custom}</section>
    </div>`;
}
