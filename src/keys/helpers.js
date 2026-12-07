import fs from "node:fs"
import { config } from "../config.js"

export const getPrivateKey = (environment = process.env) => {
  try {
    return fs.readFileSync(config.privateKeyPath(environment), "utf8")
  } catch (error) {
    throw new Error(`Failed to read private key: ${error.message}`, { cause: error })
  }
}

export const getPublicKey = (environment = process.env) => {
  try {
    return fs.readFileSync(config.publicKeyPath(environment), "utf8")
  } catch (error) {
    throw new Error(`Failed to read public key: ${error.message}`, { cause: error })
  }
}
