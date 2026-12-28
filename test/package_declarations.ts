const IMPORT_SPECIFIER_RE = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;
const RELATIVE_PREFIX_RE = /^\.{1,2}\//;

const isString = (value: unknown): value is string => typeof value === 'string';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const importSpecifiers = (declarationText: string): string[] =>
  [...declarationText.matchAll(IMPORT_SPECIFIER_RE)].map((match) => match[1]).filter(isString);

export const relativeSpecifiers = (declarationText: string): string[] =>
  importSpecifiers(declarationText).filter((specifier) => RELATIVE_PREFIX_RE.test(specifier));

const packageNameOf = (specifier: string): string => {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : (parts[0] ?? specifier);
};

export const undeclaredPackages = (declarationText: string, allowedPackages: readonly string[]): string[] => {
  const imported = importSpecifiers(declarationText)
    .filter((specifier) => !RELATIVE_PREFIX_RE.test(specifier))
    .map(packageNameOf);
  return [...new Set(imported)].filter((name) => !allowedPackages.includes(name));
};

export const listedFiles = (packageJson: unknown): string[] => {
  if (!isRecord(packageJson)) return [];
  const { files } = packageJson;
  return Array.isArray(files) ? files.filter(isString) : [];
};

const keysOf = (value: unknown): string[] => (isRecord(value) ? Object.keys(value) : []);

export const dependencyNames = (packageJson: unknown): string[] =>
  isRecord(packageJson) ? [...keysOf(packageJson.dependencies), ...keysOf(packageJson.peerDependencies)] : [];
