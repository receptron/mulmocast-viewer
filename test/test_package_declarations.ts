import { describe, it } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dependencyNames, listedFiles, relativeSpecifiers, undeclaredPackages } from './package_declarations';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const builtDeclaration = path.join(repoRoot, 'dist', 'index.d.ts');

describe('relativeSpecifiers', () => {
  it('finds the per-file imports an un-bundled declaration entry points at', () => {
    const unbundled = [
      "import { default as MulmoViewer } from './components/mulmo_viewer.vue';",
      "import { default as BeatListView } from '../components/beat_list_view.vue';",
      'export { MulmoViewer, BeatListView };',
    ].join('\n');
    assert.deepStrictEqual(relativeSpecifiers(unbundled), [
      './components/mulmo_viewer.vue',
      '../components/beat_list_view.vue',
    ]);
  });

  it('finds side-effect, type-only, re-export and import() type specifiers', () => {
    const text = [
      "import './style.css';",
      "import type { A } from './a';",
      "export * from './b';",
      "type C = import('./c').C;",
      'export { D } from "./d";',
    ].join('\n');
    assert.deepStrictEqual(relativeSpecifiers(text), ['./style.css', './a', './b', './c', './d']);
  });

  it('ignores package imports, so a bundled declaration reports nothing', () => {
    const bundled = [
      "import { DefineComponent } from 'vue';",
      "import { MulmoViewerData } from '@mulmocast/types';",
      "type X = import('vue').Ref<number>;",
      'export declare const MulmoViewer: DefineComponent;',
    ].join('\n');
    assert.deepStrictEqual(relativeSpecifiers(bundled), []);
  });

  it('returns nothing for empty text', () => {
    assert.deepStrictEqual(relativeSpecifiers(''), []);
  });
});

describe('undeclaredPackages', () => {
  const declaration = [
    "import { DefineComponent } from 'vue';",
    "import { MulmoViewerData } from '@mulmocast/types';",
    "import { Deep } from '@mulmocast/types/lib/type';",
    "import { Other } from 'other-pkg/sub';",
    "import { Local } from './local';",
  ].join('\n');

  it('reports bare imports outside the allowed packages, by package name', () => {
    assert.deepStrictEqual(undeclaredPackages(declaration, ['vue', '@mulmocast/types']), ['other-pkg']);
  });

  it('reports nothing when every bare import is allowed', () => {
    assert.deepStrictEqual(undeclaredPackages(declaration, ['vue', '@mulmocast/types', 'other-pkg']), []);
  });

  it('reports every bare import when nothing is allowed, and nothing for empty text', () => {
    assert.deepStrictEqual(undeclaredPackages(declaration, []), ['vue', '@mulmocast/types', 'other-pkg']);
    assert.deepStrictEqual(undeclaredPackages('', []), []);
  });
});

describe('dependencyNames', () => {
  it('returns the keys of dependencies and peerDependencies', () => {
    assert.deepStrictEqual(dependencyNames({ dependencies: { '@mulmocast/types': '1' } }), ['@mulmocast/types']);
    assert.deepStrictEqual(dependencyNames({ peerDependencies: { vue: '^3' } }), ['vue']);
    assert.deepStrictEqual(
      dependencyNames({ dependencies: { '@mulmocast/types': '1' }, peerDependencies: { vue: '^3' } }),
      ['@mulmocast/types', 'vue']
    );
  });

  it('returns nothing for malformed package.json values', () => {
    [null, undefined, 'x', {}, { dependencies: null }, { dependencies: 'vue' }].forEach((value) => {
      assert.deepStrictEqual(dependencyNames(value), []);
    });
  });
});

describe('listedFiles', () => {
  it('returns the string entries of files', () => {
    assert.deepStrictEqual(listedFiles({ files: ['dist/a.js', 1, 'dist/index.d.ts'] }), [
      'dist/a.js',
      'dist/index.d.ts',
    ]);
  });

  it('returns nothing for malformed package.json values', () => {
    [null, undefined, 'files', 3, [], {}, { files: 'dist' }, { files: null }].forEach((value) => {
      assert.deepStrictEqual(listedFiles(value), []);
    });
  });
});

describe('built package (runs after yarn build)', { skip: !existsSync(builtDeclaration) && 'dist/ not built' }, () => {
  it('ships every file package.json "files" promises', () => {
    const packageJson: unknown = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    const files = listedFiles(packageJson);
    assert.ok(files.length > 0, 'package.json "files" is empty');
    const missing = files.filter((file) => !existsSync(path.join(repoRoot, file)));
    assert.deepStrictEqual(missing, []);
  });

  it('emits a self-contained dist/index.d.ts that declares the components', () => {
    const declaration = readFileSync(builtDeclaration, 'utf8');
    assert.deepStrictEqual(relativeSpecifiers(declaration), []);
    const packageJson: unknown = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    assert.deepStrictEqual(undeclaredPackages(declaration, dependencyNames(packageJson)), []);
    assert.match(declaration, /export declare const MulmoViewer\b/);
  });

  it('declares every package that the built module imports', () => {
    const packageJson: unknown = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    const builtModule = readFileSync(path.join(repoRoot, 'dist', 'mulmocast-viewer.es.js'), 'utf8');
    assert.deepStrictEqual(undeclaredPackages(builtModule, dependencyNames(packageJson)), []);
  });
});
