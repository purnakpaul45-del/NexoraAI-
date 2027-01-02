import { getAuth } from "firebase-admin/auth";
import crypto from "node:crypto";
import { app } from "../config/firebase.js";
import User from "../models/userModel.js";
import redis from "../../../shared/redis/redis.js";

// ==================== LOGIN ====================

export const login = async (req, res) => {
  try {
    console.log("========== BACKEND LOGIN STARTED ==========");

    const { token } = req.body;

    if (!token) {
      console.error("Firebase ID token is missing");

      return res.status(400).json({
        message: "Firebase ID token is required",
      });
    }

    // Step 1: Verify Firebase ID token
    console.log("Step 1: Verifying Firebase token");
    console.log("Firebase Admin project:", app.options.projectId);
    console.log("Token received:", Boolean(token));

    const decoded = await getAuth(app).verifyIdToken(token);

    console.log("Firebase token verified successfully");
    console.log("Firebase UID:", decoded.uid);
    console.log("Firebase email:", decoded.email);

    // Step 2: Find or create user in MongoDB
    console.log("Step 2: Finding user in MongoDB");

    let user = await User.findOne({
      firebaseUid: decoded.uid,
    });

    if (!user) {
      console.log("User not found. Creating new user.");

      user = await User.create({
        firebaseUid: decoded.uid,
        name: decoded.name || "User",
        email: decoded.email,
        avatar: decoded.picture || "",
      });

      console.log("New user created successfully");
    } else {
      console.log("Existing user found:", user.email);
    }

    console.log("MongoDB user ready");

    // Step 3: Create session in Redis
    console.log("Step 3: Creating Redis session");

    const sessionId = crypto.randomUUID();

    const sessionData = {
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    };

    await redis.set(
      `session-${sessionId}`,
      JSON.stringify(sessionData),
      "EX",
      7 * 24 * 60 * 60
    );

    console.log("Redis session created successfully");

    // Step 4: Set secure session cookie
    console.log("Step 4: Setting session cookie");

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("session", sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    console.log("Session cookie configured successfully");
    console.log("========== BACKEND LOGIN SUCCESSFUL ==========");

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });

  } catch (error) {
    console.error("========== BACKEND LOGIN ERROR ==========");
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    return res.status(500).json({
      message: "Login failed",
      error:
        process.env.NODE_ENV === "production"
          ? "Authentication service error"
          : error.message,
    });
  }
};

// ==================== LOGOUT ====================

export const logOut = async (req, res) => {
  try {
    console.log("========== LOGOUT STARTED ==========");

    const sessionId = req.cookies?.session;

    if (sessionId) {
      await redis.del(`session-${sessionId}`);
      console.log("Redis session deleted successfully");
    }

    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("session", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
    });

    console.log("========== LOGOUT SUCCESSFUL ==========");

    return res.status(200).json({
      message: "Logout successful",
    });

  } catch (error) {
    console.error("========== LOGOUT ERROR ==========");
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    return res.status(500).json({
      message: "Logout failed",
    });
  }
};