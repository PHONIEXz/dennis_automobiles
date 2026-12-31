// Remote libSQL can omit the extended code that Prisma maps to P2002.
export function duplicate(error, columns) {
  if (error?.code === 'P2002') return true
  const message = error?.cause?.originalMessage ?? error?.message
  return error?.name === 'DriverAdapterError' &&
    message === 'SQLITE_CONSTRAINT: SQLite error: UNIQUE constraint failed: ' + columns
}
