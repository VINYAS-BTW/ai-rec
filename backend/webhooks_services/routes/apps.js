import express from "express";
import { getAppUsage, listApps, registerApp } from "../controllers/appController.js";

const router = express.Router();

router.get("/", listApps);
router.post("/register", registerApp);
router.get("/usage", getAppUsage);

export default router;
