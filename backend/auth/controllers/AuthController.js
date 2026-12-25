import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import axios from "axios";
import { z } from "zod";
import * as User from "../models/user.js";

const MIN_PASSWORD_LENGTH = 6;

const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    // bcrypt ignores everything past 72 bytes
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

/** Validates the body; answers 400 with the first problem and returns null when invalid. */
function parseBody(schema, req, res) {
  const parsed = schema.safeParse(req.body);
  if (parsed.success) return parsed.data;
  res.status(400).json({
    message: parsed.error.issues[0]?.message || "Invalid request body",
    success: false,
    details: parsed.error.flatten(),
  });
  return null;
}

function signToken(user) {
  return jwt.sign({ email: user.email, id: user.id, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: "24h",
  });
}

export const signup = async (req, res) => {
  try {
    const body = parseBody(signupSchema, req, res);
    if (!body) return;
    const { name, email, password } = body;
    if (await User.findByEmail(email)) {
      return res.status(409).json({ message: "User already exists", success: false });
    }
    await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    return res.status(201).json({ message: "Signup successful", success: true });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ message: "Internal server error", success: false });
  }
};

export const login = async (req, res) => {
  try {
    const body = parseBody(loginSchema, req, res);
    if (!body) return;
    const user = await User.findByEmail(body.email);
    // Accounts created through Google have no password. Every failure gets the same answer,
    // so the response does not reveal which emails are registered.
    const match = user?.password ? await bcrypt.compare(body.password, user.password) : false;
    if (!match) {
      return res.status(403).json({ message: "Incorrect email or password", success: false });
    }
    return res.status(200).json({
      message: "Login successful",
      success: true,
      jwttoken: signToken(user),
      email: user.email,
      name: user.name,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Internal server error", success: false });
  }
};

// AUTH_BASE_URL = URL where this auth service is reachable (used as redirect_uri for Google OAuth).
// FRONTEND_URL = URL of the frontend (where to redirect after OAuth success/failure).
const authBaseUrl = (process.env.AUTH_BASE_URL || "http://localhost:8080").replace(/\/$/, "");
const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
const googleRedirectUri = `${authBaseUrl}/auth/google/callback`;

export const googleLogin = (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.warn("Google login requested, but GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set");
    return res.redirect(`${frontendUrl}/login?error=google_unavailable`);
  }
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri,
    response_type: "code",
    scope: "openid email profile",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
};

export const googleCallback = async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) {
      // The user pressed "Cancel" on Google's consent screen.
      return res.redirect(`${frontendUrl}/login?error=google_failed`);
    }

    const tokenRes = await axios.post(
      "https://oauth2.googleapis.com/token",
      new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: googleRedirectUri,
        grant_type: "authorization_code",
      }),
    );
    const userRes = await axios.get("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenRes.data.access_token}` },
    });

    const { email, name } = userRes.data;
    const user =
      (await User.findByEmail(email)) ||
      (await User.create({ name: name || email.split("@")[0], email, password: null }));

    res.redirect(`${frontendUrl}/oauth-success?token=${signToken(user)}`);
  } catch (err) {
    console.error("Google login error:", err?.response?.data || err.message);
    res.redirect(`${frontendUrl}/login?error=google_failed`);
  }
};
