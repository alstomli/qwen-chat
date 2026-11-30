export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isOneOf<const Allowed extends readonly string[]>(
  allowed: Allowed,
  value: unknown,
): value is Allowed[number] {
  return typeof value === "string" && allowed.some((member) => member === value);
}
