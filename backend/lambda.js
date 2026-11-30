// 다른 import보다 먼저 .env를 읽어야 한다. (app.js가 불러오는 순간 JWT_SECRET을 확인함)
import "dotenv/config";

import mongoose from "mongoose";
import serverlessExpress from "@vendia/serverless-express";
import app from "./app.js";

const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  console.warn("⚠️ MONGO_URI is not set. Lambda may fail to connect to MongoDB.");
} else {
  try {
    await mongoose.connect(mongoUri);
    console.log("💾 MongoDB Connected successfully (Lambda)");
  } catch (err) {
    console.error("🔥 MongoDB connection error in Lambda:", err);
  }
}

export const handler = serverlessExpress({ app });
