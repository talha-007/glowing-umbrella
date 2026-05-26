export function safeTrim(value?: string | null): string {
  return typeof value === 'string' ? value.trim() : '';
}
