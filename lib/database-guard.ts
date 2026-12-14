export function shouldSkipDatabaseReads() {
  return process.env.STIHL_LIVE_ORDERS !== "true" || process.env.USE_DATABASE_PRODUCTS !== "true";
}
