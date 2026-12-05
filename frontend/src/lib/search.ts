export function pick<T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T,
): T {
  return options.find((option) => option === value) ?? fallback
}

export function integer(
  value: unknown,
  fallback: number,
  min = 1,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const number = Math.floor(Number(value))
  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback
}

export function flag(value: unknown): boolean {
  return value === true || value === 'true' || value === 1 || value === '1'
}

export function text(value: unknown, fallback = '', maxLength = 100): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback
}
