# fix: MulmoPlayer must not require the host's vue-i18n (#84)

## Problem

`mulmo_player.vue` called `$t('ui.player.play' | 'ui.player.pause')` in its template for the
play/pause button's `aria-label`. `$t` exists only when the host app installs vue-i18n. The
package never declares or documents that, so the player throws `t.$t is not a function` in a
host without it. This was seen in `@mulmocast/slide`'s preview app on 1.0.0.

## Approach

- `src/components/player_labels.ts` (pure):
  - `playerButtonLabel(showPause, translate)` returns the host translation when `translate` is a
    function that returns a non-empty string different from the key. Otherwise it returns the
    English fallback. vue-i18n answers a missing key with the key itself, and a throwing
    translator falls back too.
  - `readHostTranslate(host)` reads `$t` only when `'$t' in host`, so a component proxy never
    warns about an undefined property during render. It returns a function that calls `$t` on
    the host, as the template's `$t(...)` did, so a plugin whose `$t` relies on `this` still
    works.
- `src/components/use_play_pause_label.ts`: `usePlayPauseLabel(showPause)` returns a `computed`
  that reads `$t` from the component's own proxy **when evaluated**, not during setup.
  - Composition-mode vue-i18n (`legacy: false`) puts `$t` on the app's global properties. The
    proxy falls through to those.
  - Legacy-mode vue-i18n (`legacy: true`) installs `$t` per component in `beforeCreate`, which
    runs after setup.
  - Either way `$t` reads the reactive locale, so the label follows locale changes.
- `mulmo_player.vue` binds `usePlayPauseLabel(showPauseButton)` in all four places.

## Tests

- `test/test_player_labels.ts` checks the pure function in both directions: no translator, a
  non-function, the key returned back, an empty or non-string result, a throw, and a real
  translation for each state.
- `test/test_play_pause_label_wiring.ts` renders a component through `usePlayPauseLabel` with
  the real vue-i18n in SSR:
  - with no plugin, asserting Vue emits no warning
  - in composition mode, including a locale change and a host without the `ui.player` keys
  - in legacy mode, including a locale change

  Client-side rendering is not covered by a unit test: that would need a DOM dependency. It was
  checked in a real browser instead.
- The existing e2e specs, which run with i18n installed, keep asserting `Play` / `Pause`.

## Out of scope

Declaring vue-i18n as a peer dependency, and translating other strings in the library.
