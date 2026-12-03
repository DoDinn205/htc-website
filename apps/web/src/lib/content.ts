export type Content = Record<string, unknown>;

function isObject(value: unknown): value is Content {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function text(content: Content, key: string): string {
  const value = content[key];
  return typeof value === 'string' ? value : '';
}

export function number(content: Content, key: string): number | undefined {
  const value = content[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function list(content: Content, key: string): Content[] {
  const value = content[key];
  return Array.isArray(value) ? value.filter(isObject) : [];
}
