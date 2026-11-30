import { readFile } from "node:fs/promises"
import database from "./database.js"
import logger from "../utils/logging.js"

const seedPath = new URL("./seed.sql", import.meta.url)

try {
  const seedSql = await readFile(seedPath, "utf8")
  await database.query(seedSql)
  logger.info("PostgreSQL schema created successfully")
} catch (error) {
  logger.error(`Failed to create PostgreSQL schema: ${error.message}`)
  process.exitCode = 1
} finally {
  await database.end()
}

const recordPath = new URL("./records.sql", import.meta.url)

try {
  const recordSQL = await readFile(recordPath, "utf8")
  await database.query(recordSQL)
  logger.info("PostgreSQL sample db records inserted successfully")
} catch (error) {
  logger.error(`Failed to insert sample db records: ${error.message}`)
  process.exitCode = 1
} finally {
  await database.end()
}
