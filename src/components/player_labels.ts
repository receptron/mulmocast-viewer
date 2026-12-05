export type Translate = (key: string) => unknown;

export const PLAY_LABEL = { key: 'ui.player.play', fallback: 'Play' } as const;
export const PAUSE_LABEL = { key: 'ui.player.pause', fallback: 'Pause' } as const;

export const isTranslate = (value: unknown): value is Translate => typeof value === 'function';

// `in` first: a component proxy warns in dev when render reads a property it does not have.
export const readHostTranslate = (host: object | null | undefined): Translate | undefined => {
  if (!host || !('$t' in host)) return undefined;
  const translate: unknown = Reflect.get(host, '$t');
  // Called on the host, as the template's `$t(...)` was: a plugin's $t may rely on `this`.
  return isTranslate(translate) ? (key) => Reflect.apply(translate, host, [key]) : undefined;
};

const translateOrUndefined = (translate: Translate, key: string): string | undefined => {
  try {
    const translated = translate(key);
    // vue-i18n answers a missing key with the key itself.
    return typeof translated === 'string' && translated !== '' && translated !== key ? translated : undefined;
  } catch {
    return undefined;
  }
};

export const playerButtonLabel = (showPause: boolean, translate: unknown): string => {
  const label = showPause ? PAUSE_LABEL : PLAY_LABEL;
  const translated = isTranslate(translate) ? translateOrUndefined(translate, label.key) : undefined;
  return translated ?? label.fallback;
};
