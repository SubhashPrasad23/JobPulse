import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, "../../.env") });

const nodeEnvironment = process.env.NODE_ENV || "development";
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

export const config = {
  NODE_ENV: nodeEnvironment,
  PORT: Number(process.env.PORT || 4000),
  CLIENT_URL: clientUrl,
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/jobpulse",
  SESSION_SECRET: process.env.SESSION_SECRET || "jobpulse-local-development-secret",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
  googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL || `${clientUrl}/auth/google/callback`,
  isProduction: nodeEnvironment === "production",
};
