import express from "express";
import { createApp } from "./dist/server/app.js";

// Vercel detects Express from this entry's direct import and owns the listener.
const app = express();
app.use(await createApp());

export default app;
