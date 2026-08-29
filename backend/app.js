import cors from "cors";
import express from "express";
import session from "express-session";
import MongoStore from "connect-mongo";
import { configurePassport } from "./src/utils/passport.js";
import googleAuthRoutes from "./src/routes/googleauthroute.js";
import apiAuthRoutes from "./src/routes/authroute.js";
import jobsRoutes from "./src/routes/jobsroute.js";
import rawGmailRoutes from "./src/routes/rawgmailroute.js";
import { config } from "./src/config/config.js";
import { connectDB } from "./src/config/db.js";
import passport from "./src/utils/passport.js";

configurePassport();

const app = express();

app.disable("etag");
app.set("trust proxy", 1);
app.use(cors({ origin: config.CLIENT_URL, credentials: true }));

app.use(express.json({ limit: "10kb" }));
app.use(
  session({
    name: "jobmail.sid.v2",
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: config.MONGODB_URI,
      collectionName: "sessions",
      ttl: 14 * 24 * 60 * 60,
    }),
    cookie: {
      path: "/",
      httpOnly: true,
      secure: config.isProduction,
      sameSite: config.isProduction ? "none" : "lax",
      maxAge: 14 * 24 * 60 * 60 * 1000,
    },
  }),
);
app.use(passport.initialize());
app.use(passport.session());

app.use("/auth", googleAuthRoutes);
app.use("/api/auth", apiAuthRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/raw-gmail", rawGmailRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.use((error, _req, res, next) => {
  console.error(error);
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(500).json({ error: config.isProduction ? "Internal server error." : error.message });
});

connectDB()
  .then(() => {
    app.listen(config.PORT, () => {
      console.log(`API listening on http://localhost:${config.PORT}`);
      console.log(`Google OAuth callback URL: ${config.googleCallbackUrl}`);
      if (!config.googleConfigured) {
        console.warn("Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to backend/.env.");
      }
    });
  })
  .catch((error) => {
    console.error("Unable to start the API", error);
    process.exit(1);
  });

console.log(config.NODE_ENV);

export default app;