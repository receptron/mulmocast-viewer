import { describe, it } from 'node:test';
import assert from 'node:assert';
import { computed, createSSRApp, defineComponent, h, ref, type ComputedRef, type Plugin } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createI18n } from 'vue-i18n';
import { usePlayPauseLabel } from '../src/components/use_play_pause_label';
import { playerButtonLabel, readHostTranslate } from '../src/components/player_labels';

const messages = {
  en: { ui: { player: { play: 'Play', pause: 'Pause' } } },
  ja: { ui: { player: { play: '再生', pause: '一時停止' } } },
};

type Rendered = {
  html: string;
  label: ComputedRef<string>;
  showPause: ReturnType<typeof ref<boolean>>;
  vueWarnings: string[];
};

const renderWithLabel = async (plugin?: Plugin): Promise<Rendered> => {
  const showPause = ref(false);
  const captured: { label?: ComputedRef<string> } = {};
  const Player = defineComponent({
    setup() {
      const label = usePlayPauseLabel(showPause);
      captured.label = label;
      return () => h('button', { 'aria-label': label.value });
    },
  });
  const app = createSSRApp(Player);
  const vueWarnings: string[] = [];
  app.config.warnHandler = (message) => {
    vueWarnings.push(message);
  };
  if (plugin) app.use(plugin);
  const html = await renderToString(app);
  if (!captured.label) throw new Error('setup did not run');
  return { html, label: captured.label, showPause, vueWarnings };
};

describe('usePlayPauseLabel in a host without vue-i18n', () => {
  it('renders the English label instead of throwing', async () => {
    const { html, label, showPause } = await renderWithLabel();
    assert.match(html, /aria-label="Play"/);
    showPause.value = true;
    assert.strictEqual(label.value, 'Pause');
  });

  it('does not make Vue warn about a missing $t', async () => {
    const { vueWarnings } = await renderWithLabel();
    assert.deepStrictEqual(vueWarnings, []);
  });
});

describe('usePlayPauseLabel with vue-i18n in composition mode', () => {
  it('translates and follows a locale change', async () => {
    const i18n = createI18n({ legacy: false, locale: 'ja', fallbackLocale: 'en', messages });
    const { html, label, showPause } = await renderWithLabel(i18n);
    assert.match(html, /aria-label="再生"/);
    i18n.global.locale.value = 'en';
    assert.strictEqual(label.value, 'Play');
    showPause.value = true;
    assert.strictEqual(label.value, 'Pause');
  });

  it('falls back to English when the host lacks the ui.player keys', async () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'ja',
      messages: { ja: {} },
      missingWarn: false,
      fallbackWarn: false,
    });
    const { html } = await renderWithLabel(i18n);
    assert.match(html, /aria-label="Play"/);
  });
});

const captureConsoleWarnings = async (run: () => Promise<void>): Promise<string[]> => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map(String).join(' '));
  };
  try {
    await run();
  } finally {
    console.warn = originalWarn;
  }
  return warnings;
};

const hostWithoutPlayerKeys = { en: { other: 'Other' }, ja: { other: 'その他' } };

describe('usePlayPauseLabel with vue-i18n lacking the ui.player keys', () => {
  [true, false].forEach((legacy) => {
    it(`falls back to English without an intlify warning (legacy: ${legacy})`, async () => {
      const i18n = createI18n({ legacy, locale: 'ja', fallbackLocale: 'en', messages: hostWithoutPlayerKeys });
      const labels: string[] = [];
      const warnings = await captureConsoleWarnings(async () => {
        const { html, label, showPause } = await renderWithLabel(i18n);
        labels.push(html);
        showPause.value = true;
        labels.push(label.value);
      });
      assert.match(labels[0] ?? '', /aria-label="Play"/);
      assert.strictEqual(labels[1], 'Pause');
      assert.deepStrictEqual(warnings, []);
    });
  });

  it('picks up the host translation once the active locale has the key', async () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'ja',
      messages: { ja: {}, en: { ui: { player: { play: 'Play now', pause: 'Hold' } } } },
    });
    const warnings = await captureConsoleWarnings(async () => {
      const { html, label } = await renderWithLabel(i18n);
      assert.match(html, /aria-label="Play"/);
      i18n.global.locale.value = 'en';
      assert.strictEqual(label.value, 'Play now');
    });
    assert.deepStrictEqual(warnings, []);
  });
});

describe('host $te and fallbackLocale', () => {
  const hostPlayerKeys = { ui: { player: { play: 'Play now', pause: 'Hold' } } };

  // A plain computed, not SSR: SSR re-runs a computed on every read, so it cannot show what is tracked.
  it("re-evaluates when only the host's $te answer changes", () => {
    const hostHasKeys = ref(false);
    const host = { $te: (): boolean => hostHasKeys.value, $t: (key: string): string => `host:${key}` };
    const label = computed(() => playerButtonLabel(false, readHostTranslate(host)));
    assert.strictEqual(label.value, 'Play');
    hostHasKeys.value = true;
    assert.strictEqual(label.value, 'host:ui.player.play');
  });

  it("uses the host's fallbackLocale translation, as $t did before", async () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'ja',
      fallbackLocale: 'en',
      fallbackWarn: false,
      messages: { ja: {}, en: hostPlayerKeys },
    });
    const { html } = await renderWithLabel(i18n);
    assert.match(html, /aria-label="Play now"/);
  });
});

describe('usePlayPauseLabel with vue-i18n in legacy mode', () => {
  it('translates through the per-component $t legacy mode installs', async () => {
    const i18n = createI18n({ legacy: true, locale: 'ja', fallbackLocale: 'en', messages });
    const { html, label, showPause } = await renderWithLabel(i18n);
    assert.match(html, /aria-label="再生"/);
    showPause.value = true;
    assert.strictEqual(label.value, '一時停止');
    i18n.global.locale = 'en';
    assert.strictEqual(label.value, 'Pause');
  });
});

describe('readHostTranslate', () => {
  it('reads $t only when the host has a function there', () => {
    assert.strictEqual(readHostTranslate({}), undefined);
    assert.strictEqual(readHostTranslate({ $t: 'not a function' }), undefined);
    assert.strictEqual(readHostTranslate(null), undefined);
    assert.strictEqual(readHostTranslate(undefined), undefined);
  });

  it('calls $t on the host, for a plugin whose $t relies on this', () => {
    const host = {
      prefix: 'host:',
      $t(this: { prefix: string }, key: string): string {
        return this.prefix + key;
      },
    };
    const translate = readHostTranslate(host);
    assert.ok(translate);
    assert.strictEqual(translate('ui.player.play'), 'host:ui.player.play');
  });

  it('asks $te first and skips $t for a key the host does not have', () => {
    const calls: string[] = [];
    const host = {
      known: new Set(['ui.player.pause']),
      $te(this: { known: Set<string> }, key: string): boolean {
        calls.push(`te:${key}`);
        return this.known.has(key);
      },
      $t(key: string): string {
        calls.push(`t:${key}`);
        return `translated:${key}`;
      },
    };
    const translate = readHostTranslate(host);
    assert.ok(translate);
    assert.strictEqual(playerButtonLabel(false, translate), 'Play');
    assert.strictEqual(playerButtonLabel(true, translate), 'translated:ui.player.pause');
    assert.deepStrictEqual(calls, ['te:ui.player.play', 'te:ui.player.pause', 't:ui.player.pause']);
  });

  it('uses $t alone when $te is absent or not a function', () => {
    const $t = (key: string): string => `t:${key}`;
    [{ $t }, { $t, $te: 'yes' }, { $t, $te: null }].forEach((host) => {
      assert.strictEqual(readHostTranslate(host)?.('k'), 't:k');
    });
  });

  it('calls $t when $te answers anything but false', () => {
    const $t = (key: string): string => `t:${key}`;
    [true, undefined, 'yes'].forEach((answer) => {
      assert.strictEqual(readHostTranslate({ $t, $te: () => answer })?.('k'), 't:k');
    });
  });

  it('falls back to English when $te throws', () => {
    const host = {
      $t: (key: string): string => `t:${key}`,
      $te: (): boolean => {
        throw new Error('no i18n instance');
      },
    };
    assert.strictEqual(playerButtonLabel(false, readHostTranslate(host)), 'Play');
  });
});
