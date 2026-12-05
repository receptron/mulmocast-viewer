import { describe, it } from 'node:test';
import assert from 'node:assert';
import { isTranslate, playerButtonLabel, PLAY_LABEL, PAUSE_LABEL } from '../src/components/player_labels';

const JA: Record<string, string> = { [PLAY_LABEL.key]: '再生', [PAUSE_LABEL.key]: '一時停止' };
const vueI18nLike = (key: string): string => JA[key] ?? key;

describe('playerButtonLabel without a host translator', () => {
  const absentHosts: [string, unknown][] = [
    ['undefined', undefined],
    ['null', null],
    ['a string', 'Play'],
    ['an object', { t: vueI18nLike }],
    ['a number', 0],
  ];
  absentHosts.forEach(([name, translate]) => {
    it(`falls back to English when the host's $t is ${name}`, () => {
      assert.strictEqual(playerButtonLabel(false, translate), 'Play');
      assert.strictEqual(playerButtonLabel(true, translate), 'Pause');
    });
  });
});

describe('playerButtonLabel with a host translator', () => {
  it('uses the translation for each state', () => {
    assert.strictEqual(playerButtonLabel(false, vueI18nLike), '再生');
    assert.strictEqual(playerButtonLabel(true, vueI18nLike), '一時停止');
  });

  it('asks for the play key when paused and the pause key when playing', () => {
    const asked: string[] = [];
    const recorder = (key: string): string => {
      asked.push(key);
      return key;
    };
    playerButtonLabel(false, recorder);
    playerButtonLabel(true, recorder);
    assert.deepStrictEqual(asked, [PLAY_LABEL.key, PAUSE_LABEL.key]);
  });

  const unusableAnswers: [string, (key: string) => unknown][] = [
    ['the key itself (missing message)', (key) => key],
    ['an empty string', () => ''],
    ['a non-string', () => 42],
    ['undefined', () => undefined],
    [
      'a throw',
      () => {
        throw new Error('no i18n instance');
      },
    ],
  ];
  unusableAnswers.forEach(([name, translate]) => {
    it(`falls back to English when the translator returns ${name}`, () => {
      assert.strictEqual(playerButtonLabel(false, translate), PLAY_LABEL.fallback);
      assert.strictEqual(playerButtonLabel(true, translate), PAUSE_LABEL.fallback);
    });
  });
});

describe('isTranslate', () => {
  it('accepts functions only', () => {
    assert.strictEqual(isTranslate(vueI18nLike), true);
    assert.strictEqual(isTranslate(undefined), false);
    assert.strictEqual(isTranslate('t'), false);
    assert.strictEqual(isTranslate({}), false);
  });
});
