import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { readFileSync } from "fs";

import { cert, getApps, initializeApp } from "firebase-admin/app";

const currentDir = dirname(fileURLToPath(import.meta.url));

// Load Auth service environment variables
dotenv.config({
    path: resolve(currentDir, "../.env")
});

let serviceAccount;

// Render: Read credentials from environment variable
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} 
// Local: Read credentials from JSON file
else {
    const serviceAccountPath = resolve(
        currentDir,
        "../serviceAccountKey.json"
    );

    serviceAccount = JSON.parse(
        readFileSync(serviceAccountPath, "utf8")
    );
}

export const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount)
    });

console.log("Firebase Admin initialized successfully");