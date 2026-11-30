import express from "express";
import mongoose from "mongoose";

const router = express.Router();

// Keep-alive target for the external cron (Render's free tier sleeps after ~15 min idle). 503 when Mongo is down.
router.get("/", (_req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ status: up ? "ok" : "degraded", checks: { mongo: up ? "up" : "down" } });
});

export default router;
