import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createSSRApp, defineComponent, h, ref, type ComputedRef, type Plugin } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createI18n } from 'vue-i18n';
import { usePlayPauseLabel } from '../src/components/use_play_pause_label';
import { readHostTranslate } from '../src/components/player_labels';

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
});
