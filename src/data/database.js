import pg from "pg"
import "../config.js"
import { requiredSchema, schemaQuery } from "./schema.js"

const { Pool } = pg
const requiredDatabaseVariables = [
  "PGHOST",
  "PGPORT",
  "PGDATABASE",
  "PGUSER",
  "PGPASSWORD"
]
const missingDatabaseVariables = requiredDatabaseVariables.filter((name) => !process.env[name])

if (missingDatabaseVariables.length > 0) {
  throw new Error(`Missing PostgreSQL configuration: ${missingDatabaseVariables.join(", ")}`)
}

const database = new Pool()

export const verifyDatabaseConnection=async()=>{
  await database.query("SELECT 1")
}

export async function verifyDBSchema() {
  const { rows } = await database.query(schemaQuery, [Object.keys(requiredSchema)])
  const issues = []

  for (const [table, expected] of Object.entries(requiredSchema)) {
    const objects = rows.filter((row) => row.table_name === table)
    if (!objects.some((row) => row.kind === "table")) {
      issues.push(`missing table ${table}`)
      continue
    }

    const columns = new Map(objects
      .filter((row) => row.kind === "column")
      .map((row) => [row.object_name, row.definition]))

    for (const [column, definition] of Object.entries(expected.columns)) {
      const actual = columns.get(column)
      if (actual !== definition) {
        issues.push(`${table}.${column} expected ${definition}, found ${actual ?? "no column"}`)
      }
    }

    for (const [kind, definitions] of [
      ["constraint", expected.constraints],
      ["index", expected.indexes ?? []]
    ]) {
      const actual = new Set(objects
        .filter((row) => row.kind === kind)
        .map((row) => row.definition))

      for (const definition of definitions) {
        if (!actual.has(definition)) {
          issues.push(`${table} missing required ${kind} ${definition}`)
        }
      }
    }
  }

  if (issues.length > 0) {
    throw new Error(`Invalid PostgreSQL schema:
${issues.join("\n")}`)
  }
}

export default database
