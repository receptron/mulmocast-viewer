const RELATIVE_SPECIFIER_RE = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]*)['"]/g;

const isString = (value: unknown): value is string => typeof value === 'string';

export const relativeSpecifiers = (declarationText: string): string[] =>
  [...declarationText.matchAll(RELATIVE_SPECIFIER_RE)].map((match) => match[1]).filter(isString);

export const listedFiles = (packageJson: unknown): string[] => {
  if (typeof packageJson !== 'object' || packageJson === null || !('files' in packageJson)) return [];
  const { files } = packageJson;
  return Array.isArray(files) ? files.filter(isString) : [];
};
