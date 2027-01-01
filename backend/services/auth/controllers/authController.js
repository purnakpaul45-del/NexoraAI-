
import { getAuth } from "firebase-admin/auth";
import crypto from "node:crypto";
import {app} from "../config/firebase.js";
import User from "../models/userModel.js";
import redis from "../../../shared/redis/redis.js";

export const login = async (req, res) => {
  try {
    console.log("========== LOGIN STARTED ==========");

    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        message: "Firebase ID token is required",
      });
    }

    console.log("Step 1: Verifying Firebase token");

    const decoded = await getAuth(app).verifyIdToken(token);

    console.log("Step 1 successful: Firebase user verified");
    console.log("Firebase UID:", decoded.uid);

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
    }

    console.log("Step 2 successful: MongoDB user ready");

    console.log("Step 3: Creating session");

    const sessionId = crypto.randomUUID();

    await redis.set(
      `session-${sessionId}`,
      JSON.stringify({
        userId: user._id.toString(),
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      }),
      "EX",
      7 * 24 * 60 * 60
    );

    console.log("Step 3 successful: Redis session created");

    console.log("Step 4: Setting session cookie");

    res.cookie("session", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    console.log("========== LOGIN SUCCESSFUL ==========");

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
    console.error("========== LOGIN ERROR ==========");
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    return res.status(500).json({
      message: "Login failed",
      error: process.env.NODE_ENV === "production"
        ? "Authentication service error"
        : error.message,
    });
  }
};

export const logOut = async (req, res) => {
  try {
    const session = req.cookies?.session;

    if (session) {
      await redis.del(`session-${session}`);
    }

    res.clearCookie("session", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      message: "Logout successful",
    });

  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      message: "Logout failed",
    });
  }
};
