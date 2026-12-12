import express from "express"
import cors from "cors"
import database, { verifyDatabaseConnection, verifyDBSchema } from "./data/database.js"
import logger from "./utils/logging.js"
import { jsonBodyCheck } from "./utils/jsonBodyCheck.js"
import rateLimiter from "./utils/rateLimit.js"


//Import Routes and supporting endpoints
import { authRoutes } from "./domains/authentication/index.js"
import { deviceRoutes }  from "./domains/devices/index.js"
import { deviceTypeRoutes } from "./domains/deviceTypes/index.js"
import { deviceModelRoutes } from "./domains/deviceModels/index.js"
import { deviceDeploymentRoutes } from "./domains/deviceDeployments/index.js"
import { metaRoutes } from "./domains/metadata/index.js"

//Keys Helpers
import { getPrivateKey, getPublicKey } from "./keys/helpers.js"

import pinoHttp from "pino-http";


const app = express();
const port = 3000;
app.use(cors());
app.use(rateLimiter)
app.use(express.json(), jsonBodyCheck);
app.use(pinoHttp())

//UNPROTECTED ROUTES
app.get("/", (req, res) => {
  res.send("IOT-AUTH-SERVER");
});

//Use JWKS route
app.use("/.well-known", metaRoutes)
//Use authentication routes
app.use("/", authRoutes)
//Use device routes
app.use("/devices", deviceRoutes)
app.use("/device-types", deviceTypeRoutes)
app.use("/device-models", deviceModelRoutes)
app.use("/device-deployments", deviceDeploymentRoutes)


//Catch any random/unhandled route (404 handler)
app.use(function(req, res, next) {
  res.status(404).send("Route not found");
 });


const startServer=async()=>{
  
  try{
    // Confirm both JWT key files are readable
    getPrivateKey()
    getPublicKey()
    //Check DB Connection
    await verifyDatabaseConnection()

    //Check DB Schema
    await verifyDBSchema()

    app.listen(port, (error) => {
    if (error) {
      const message = error.code === "EADDRINUSE"
        ? `Port ${port} is already in use`
        : `Failed to listen on port ${port}`

      logger.error({ err: error }, message)
      process.exitCode = 1
      void database.end()
      return
    }

  console.log(`AUTH Service listening on port ${port}`)
})

  } catch (error) {
    logger.error({ err: error }, "Failed to launch Auth service")
    await database.end()
    process.exitCode = 1
  }
}



await startServer()
