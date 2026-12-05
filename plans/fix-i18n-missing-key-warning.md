# fix: no intlify warning when the host's vue-i18n lacks the player keys (#89)

## Problem

`readHostTranslate` calls the host's `$t('ui.player.play' | 'ui.player.pause')` unconditionally.
A host that installs vue-i18n without those keys gets `[intlify] Not found ... key` dev warnings
each time the label is evaluated (absent on 0.2.4, which had no host translation).

## Approach

- `src/components/player_labels.ts`: read `$t` and `$te` through one helper (same `'name' in host`
  guard and `Reflect.apply` receiver). When `$te` exists, call it first. If it answers `false`,
  return the key, which `playerButtonLabel` already treats as "missing" and maps to `Play`/`Pause`,
  without calling `$t`. Any other answer, or no `$te`, calls `$t` as before. A throwing `$te` is
  caught by the existing fallback path.
- `use_play_pause_label.ts` is unchanged: it already reads the host lazily inside the computed, so
  `$te` is read at evaluation time too (legacy mode installs both in `beforeCreate`).

## Behaviour

- Host without vue-i18n: unchanged (`Play`/`Pause`, no Vue warning).
- Host with the keys: translated, composition and legacy mode, locale change reactive.
- Host without the keys: `Play`/`Pause`, no intlify warning.
- Host with the keys only in its `fallbackLocale`: `$te(key)` without a locale walks the same
  fallback chain as `$t` (vue-i18n 11), so the host's fallback-locale message is used, as before.
  Any fallback warning there is the host's own `fallbackWarn` setting.

## Tests

`test/test_play_pause_label_wiring.ts` captures `console.warn` while rendering with a vue-i18n
lacking the keys (both modes) and asserts none, plus a locale switch onto a locale that has the
keys, a plain (non-SSR) computed proving `$te`'s reads are tracked, the fallbackLocale case, plus `readHostTranslate` unit cases for `$te` (false / other answers / absent / throws).
Break-verified: against main's `player_labels.ts` the new cases fail with the intlify warnings.
