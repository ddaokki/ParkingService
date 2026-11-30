// backend/server.js
// Local development entrypoint (not used by AWS Lambda)
// 다른 import보다 먼저 .env를 읽어야 한다. (app.js가 불러오는 순간 JWT_SECRET을 확인함)
import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import startScheduler from "./utils/scheduler.js";

const PORT = process.env.PORT || 8080;

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("💾 MongoDB Connected successfully (local server)");

    // Scheduler only makes sense on a long-running server
    try {
      startScheduler();
      console.log("⏰ Scheduler started");
    } catch (err) {
      console.error("Scheduler start error:", err);
    }

    app.listen(PORT, () => {
      console.log(`🚗 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("🔥 MongoDB connection error:", err);
  }
};

start();
