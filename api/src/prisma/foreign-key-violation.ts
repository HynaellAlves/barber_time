export function isForeignKeyViolation(err: unknown): boolean {
  return (err as { sqlState?: string } | null)?.sqlState === '23503';
}
