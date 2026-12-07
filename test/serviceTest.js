import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { newDevice, registrationCode, registrationHeaders, requestService, uuidPattern } from "./http-fixtures.js"

const SERVICE_URL = process.env.SERVICE_URL ?? "http://localhost:3000"
const request = (path, options) => requestService(SERVICE_URL, path, options)
const readResponseText = async(response) => (await response.text()).trim()

const assertNoAuthenticationFields = (device) => {
  for (const field of ["secret", "hashed_key", "ds_hashed_key", "last_refresh", "dt_last_refresh"]) {
    assert.equal(Object.hasOwn(device, field), false, `Device response exposes ${field}`)
  }
}

test("auth service is reachable", async() => {
  let response

  try {
    response = await request("/")
  } catch (error) {
    assert.fail(`Could not reach the auth service at ${SERVICE_URL}: ${error.message}`)
  }

  assert.equal(response.status, 200)
  assert.equal(await readResponseText(response), "IOT-AUTH-SERVER")
})

test("GET /.well-known/jwks.json returns the signing key", async() => {
  const response = await request("/.well-known/jwks.json")
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.ok(Array.isArray(body.keys))
  assert.ok(body.keys.length > 0)
  assert.equal(body.keys[0].kty, "RSA")
  assert.equal(body.keys[0].kid, "auth-key-1")
  assert.equal(body.keys[0].use, "sig")
  assert.equal(body.keys[0].alg, "RS256")
  assert.equal(typeof body.keys[0].n, "string")
  assert.equal(typeof body.keys[0].e, "string")
})

test("POST /register rejects a request with missing fields", async() => {
  const response = await request("/register", {
    method: "POST",
    headers: registrationHeaders(),
    body: JSON.stringify({ name: "incomplete-device" })
  })

  assert.equal(response.status, 400)
  assert.equal(await readResponseText(response), "serial_number must be a non-empty string no longer than 100 characters")
})

test("POST /register rejects an invalid registration code when one is configured", async(t) => {
  if (!registrationCode) {
    t.skip("REGISTRATION_CODE is not configured")
    return
  }

  const response = await request("/register", {
    method: "POST",
    headers: registrationHeaders({ "x-registration-code": registrationCode === "invalid-test-code" ? "different-test-code" : "invalid-test-code" }),
    body: JSON.stringify({})
  })

  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), {
    error: "Valid registration code required"
  })
})

let deviceRegistration

const registerDevice = async() => {
  const device = newDevice("service")
  const response = await request("/register", {
    method: "POST",
    headers: registrationHeaders(),
    body: JSON.stringify(device)
  })

  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.message, "Device successfully registered and authenticated")
  assert.match(body.uuid, uuidPattern)
  assert.match(body.secret, /^[a-f0-9]{64}$/)
  return { ...device, uuid: body.uuid, secret: body.secret }
}

const getRegisteredDevice = () => (deviceRegistration ??= registerDevice())

test("POST /register registers a valid device", async() => {
  await getRegisteredDevice()
})

test("POST /refresh rejects an invalid request body", async() => {
  const response = await request("/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ uuid: randomUUID() })
  })

  assert.equal(response.status, 400)
  assert.equal(
    await readResponseText(response),
    "Refresh request body must only include uuid and secret, with optional config"
  )
})

test("POST /refresh rejects an incorrect secret", async() => {
  const registeredDevice = await getRegisteredDevice()

  const response = await request("/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      uuid: registeredDevice.uuid,
      secret: (registeredDevice.secret.startsWith("0") ? "1" : "0") + registeredDevice.secret.slice(1)
    })
  })

  assert.equal(response.status, 403)
  assert.equal(await readResponseText(response), "Refresh request failed. UNAUTHORIZED DEVICE")
})

test("POST /refresh issues a credential for a registered device", async() => {
  const registeredDevice = await getRegisteredDevice()

  const response = await request("/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      uuid: registeredDevice.uuid,
      secret: registeredDevice.secret
    })
  })
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.match(body.access_token, /^[^.]+\.[^.]+\.[^.]+$/)
  assert.equal(body.token_type, "Bearer")
  assert.ok(body.expires_in)
})

test("GET /devices returns registered devices without secret hashes", async() => {
  const registeredDevice = await getRegisteredDevice()

  const response = await request("/devices")
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.ok(Array.isArray(body))

  const device = body.find(({ uuid }) => uuid === registeredDevice.uuid)
  assert.ok(device, "The newly registered device should be in the device list")
  assert.equal(device.name, registeredDevice.name)
  assert.equal(device.serial_number, registeredDevice.serial_number)
  assert.equal(device.mac_addr, registeredDevice.mac_addr)
  assert.equal(device.ip, registeredDevice.ip)
  assertNoAuthenticationFields(device)
})

test("GET /devices/:uuid returns one public device", async() => {
  const registeredDevice = await getRegisteredDevice()

  const response = await request(`/devices/${registeredDevice.uuid}`)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.uuid, registeredDevice.uuid)
  assert.equal(body.name, registeredDevice.name)
  assert.equal(body.serial_number, registeredDevice.serial_number)
  assertNoAuthenticationFields(body)
})

test("GET /devices/:uuid returns 404 for an unknown device", async() => {
  const response = await request(`/devices/${randomUUID()}`)

  assert.equal(response.status, 404)
  assert.equal(await readResponseText(response), "Device not found")
})

test("invalid JSON is rejected", async() => {
  const response = await request("/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{invalid-json"
  })

  assert.equal(response.status, 400)
  assert.deepEqual(await response.json(), {
    error: "Invalid JSON",
    message: "The request body could not be parsed as valid JSON. Please check your syntax."
  })
})

test("unknown routes return 404", async() => {
  const response = await request("/route-that-does-not-exist")

  assert.equal(response.status, 404)
  assert.equal(await readResponseText(response), "Route not found")
})
