# fix: MulmoPlayer must not require the host's vue-i18n (#84)

## Problem

`mulmo_player.vue` calls `$t('ui.player.play' | 'ui.player.pause')` in its template for the
play/pause button's `aria-label`. `$t` exists only when the host app installs vue-i18n, which
the package never declares or documents, so the player throws `t.$t is not a function` in a
host without it (seen in `@mulmocast/slide`'s preview app on 1.0.0).

## Approach

- New pure module `src/components/player_labels.ts`:
  - `playerButtonLabel(showPause, translate)` returns the host translation when `translate` is a
    function that knows the key, otherwise the English fallback.
  - "Knows the key" means the result is a non-empty string different from the key, which is what
    vue-i18n returns for a missing key.
  - A throwing `translate` falls back as well.
  - `isTranslate` is a type guard for the value read off the host's global properties.
- `mulmo_player.vue` reads `$t` once from `getCurrentInstance()?.appContext.config.globalProperties`
  and binds a `computed` label in all four places. The computed re-evaluates on locale changes
  because vue-i18n's `$t` reads the reactive locale.
- Tests: `test/test_player_labels.ts` covers both directions:
  - no translator
  - a non-function
  - a translator that returns the key, an empty string or a non-string, or that throws
  - a real translation for each state
  The existing e2e specs, which run with i18n installed, keep asserting `Play` / `Pause`.

## Out of scope

Declaring vue-i18n as a peer dependency, and translating other strings in the library.
