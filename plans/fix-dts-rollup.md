# fix: bundle the published type declarations again (#87)

## Problem

Since the `vite-plugin-dts` v4 → v5 upgrade (66586a5) the published `dist/index.d.ts` re-imports
`./components/*.vue` declarations that are not in the tarball, so hosts get untyped components
(or `TS2307` with `skipLibCheck: false`). 0.2.4 shipped a single rolled-up declaration file.

## Root cause

- v5 renamed `rollupTypes` to `bundleTypes`; the old key in `vite.lib.ts` is silently ignored.
- v5 made `@microsoft/api-extractor` an optional peer dependency, so it is no longer installed.
- `vite.lib.ts` is outside every tsconfig `include`, so the unknown option was never typechecked.

## Changes

1. `vite.lib.ts`: `bundleTypes: true`; drop the removed `logLevel` option.
2. `yarn add -D @microsoft/api-extractor` (v5 throws if `bundleTypes` is on without it).
3. `tsconfig.node.json`: include `vite.lib.ts`, so a renamed option fails `yarn typecheck` (TS2353).
4. `package.json` `files`: drop `dist/lib/type.d.ts` — not emitted since `src/lib/type.ts` was removed, and absent from the 0.2.4 tarball too.
5. `test/test_package_declarations.ts`: after `yarn build` (CI order), every `files` entry exists and
   `dist/index.d.ts` has no relative import specifiers; skipped when `dist/` is not built.

## Verification

- `yarn build` → `npm pack --dry-run`: the tarball holds `dist/index.d.ts`, `.es.js`, `.umd.js`, `.css`, and `dist/index.d.ts` imports only `vue` and `@mulmocast/types`.
- Throwaway consumer (`vue-tsc`, `skipLibCheck: true`): `<MulmoViewer :base-path="123" />` fails with the packed branch tarball and passes against published 1.0.1.
- Runtime bundles are byte-identical to main's build (`shasum`).
- The new test fails on main's `dist/` and on the old `files` list.
