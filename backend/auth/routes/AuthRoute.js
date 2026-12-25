import express from "express";
import { signup, login, googleLogin, googleCallback } from "../controllers/AuthController.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/google", googleLogin);
router.get("/google/callback", googleCallback);

export default router;
