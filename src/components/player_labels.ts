export type Translate = (key: string) => unknown;

export const PLAY_LABEL = { key: 'ui.player.play', fallback: 'Play' } as const;
export const PAUSE_LABEL = { key: 'ui.player.pause', fallback: 'Pause' } as const;

export const isTranslate = (value: unknown): value is Translate => typeof value === 'function';

// `in` first: a component proxy warns in dev when render reads a property it does not have.
const readHostMethod = (host: object, name: '$t' | '$te'): Translate | undefined => {
  if (!(name in host)) return undefined;
  const method: unknown = Reflect.get(host, name);
  // Called on the host, as the template's `$t(...)` was: a plugin's $t may rely on `this`.
  return isTranslate(method) ? (key) => Reflect.apply(method, host, [key]) : undefined;
};

export const readHostTranslate = (host: object | null | undefined): Translate | undefined => {
  if (!host) return undefined;
  const translate = readHostMethod(host, '$t');
  if (!translate) return undefined;
  const hasKey = readHostMethod(host, '$te');
  if (!hasKey) return translate;
  // Ask $te first: vue-i18n's $t logs a dev warning for every missing key, $te does not.
  return (key) => (hasKey(key) === false ? key : translate(key));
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
