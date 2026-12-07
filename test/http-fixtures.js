import { randomBytes, randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { setTimeout as delay } from "node:timers/promises"
import dotenv from "dotenv"

const envFile = await readFile(new URL("../.env", import.meta.url), "utf8").catch((error) => {
  if (error.code === "ENOENT") {
    return ""
  }
  throw error
})

export const registrationCode = process.env.REGISTRATION_CODE ?? dotenv.parse(envFile).REGISTRATION_CODE
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const registrationHeaders = (extraHeaders = {}) => ({
  "content-type": "application/json",
  ...(registrationCode ? { "x-registration-code": registrationCode } : {}),
  ...extraHeaders
})

export const newDevice = (label) => {
  const id = randomUUID()
  const macSuffix = randomBytes(5).toString("hex").match(/../g).join(":")
  return {
    name: `${label}-test-${id}`,
    serial_number: id,
    mac_addr: `02:${macSuffix}`,
    ip: "192.0.2.10",
    authenticate: 1
  }
}

export const requestService = async(baseUrl, path, options = {}) => {
  const send = () => fetch(`${baseUrl}${path}`, {
    ...options,
    signal: AbortSignal.timeout(10_000)
  })

  const response = await send()
  const retryAfter = Number(response.headers.get("retry-after"))

  // The service and example tests share the auth service's request quota.
  if (response.status === 429 && Number.isInteger(retryAfter) && retryAfter > 0 && retryAfter <= 60) {
    await response.body?.cancel()
    await delay(retryAfter * 1000)
    return send()
  }

  return response
}
