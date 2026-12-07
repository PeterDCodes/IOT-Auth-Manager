import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"

export const ROOT_DIR = fileURLToPath(new URL("../", import.meta.url))

const result = dotenv.config({ path: path.join(ROOT_DIR, ".env"), quiet: true })
if (result.error && result.error.code !== "ENOENT") {
  throw result.error
}

function resolveKeyPath(name, environment) {
  const value = environment[name]
  if (!value?.trim()) {
    throw new Error(`Missing JWT key configuration: ${name}`)
  }
  return path.resolve(ROOT_DIR, value)
}

export const config = {
  privateKeyPath(environment = process.env) {
    return resolveKeyPath("JWT_PRIVATE_KEY_PATH", environment)
  },

  publicKeyPath(environment = process.env) {
    return resolveKeyPath("JWT_PUBLIC_KEY_PATH", environment)
  }
}
