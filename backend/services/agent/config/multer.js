import fs from "fs";
import path from "path";
import multer from "multer";

// =========================================
// TEMP DIRECTORY
// =========================================

const uploadDir = path.resolve("./temp");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}


// =========================================
// STORAGE CONFIGURATION
// =========================================

const storage = multer.diskStorage({

    destination(req, file, cb) {
        cb(null, uploadDir);
    },

    filename(req, file, cb) {

        const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");

        cb(null, `${Date.now()}-${safeName}`);

    }

});


// =========================================
// FILE FILTER
// =========================================

const fileFilter = (req, file, cb) => {

    if (
        file.mimetype === "application/pdf" ||
        file.mimetype.startsWith("image/")
    ) {

        cb(null, true);

    } else {

        cb(new Error("Only PDF and image files are allowed."));

    }

};


// =========================================
// MULTER CONFIGURATION
// =========================================

const upload = multer({

    storage,

    fileFilter,

    limits: {
        fileSize: 20 * 1024 * 1024
    }

});


export default upload;