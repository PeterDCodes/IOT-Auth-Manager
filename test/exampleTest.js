import assert from "node:assert/strict"
import test from "node:test"
import { newDevice, registrationHeaders, requestService, uuidPattern } from "./http-fixtures.js"

const SERVICE_URL = process.env.SERVICE_URL ?? "http://localhost:3000"
const EXAMPLE_URL = process.env.EXAMPLE_URL ?? "http://localhost:3001"
const REQUEST_TIMEOUT_MS = 10_000

const request = (path, options = {}) => fetch(`${EXAMPLE_URL}${path}`, {
  ...options,
  signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
})

test("middleware example is reachable through its public route", async() => {
  let response

  try {
    response = await request("/public")
  } catch (error) {
    assert.fail(`Could not reach the middleware example at ${EXAMPLE_URL}: ${error.message}`)
  }

  assert.equal(response.status, 200)
  assert.equal((await response.text()).trim(), "PUBLIC ROUTE")
})

test("GET /protected requires a device ID", async() => {
  const response = await request("/protected")

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: "Device ID required" })
})

test("GET /protected requires a bearer token", async() => {
  const response = await request("/protected", {
    headers: { "x-device-id": "1" }
  })

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: "Bearer access token required" })
})

test("GET /protected rejects an invalid bearer token", async() => {
  const response = await request("/protected", {
    headers: {
      "x-device-id": "1",
      authorization: "Bearer invalid-token"
    }
  })

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: "Invalid or expired access token" })
})

test("GET /protected accepts a valid service credential", async() => {
  const registrationResponse = await requestService(SERVICE_URL, "/register", {
    method: "POST",
    headers: registrationHeaders(),
    body: JSON.stringify(newDevice("example"))
  })

  assert.equal(registrationResponse.status, 200)
  const { uuid, secret } = await registrationResponse.json()
  assert.match(uuid, uuidPattern)
  assert.match(secret, /^[a-f0-9]{64}$/)

  const refreshResponse = await requestService(SERVICE_URL, "/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ uuid, secret })
  })

  assert.equal(refreshResponse.status, 200)
  const { access_token } = await refreshResponse.json()
  assert.match(access_token, /^[^.]+\.[^.]+\.[^.]+$/)

  const response = await request("/protected", {
    headers: {
      "x-device-id": uuid,
      authorization: `Bearer ${access_token}`
    }
  })

  assert.equal(response.status, 200)
  assert.equal((await response.text()).trim(), "PROTECTED ROUTE")
})
