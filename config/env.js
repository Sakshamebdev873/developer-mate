import { config } from "dotenv";

config();

const required = ["MONGO_URL", "JWT_SECRET", "GEMINI_API_KEY"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}. Add them to .env (see .env.example).`);
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5100,
  isProduction: process.env.NODE_ENV === "production",
  mongoUrl: process.env.MONGO_URL,
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-flash-latest",
    titleModel: process.env.GEMINI_TITLE_MODEL || "gemini-flash-lite-latest",
  },
};
