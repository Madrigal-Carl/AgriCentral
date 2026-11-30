import express from "express";
import { getUploadSignature } from "../controllers/upload.controller.js";
import { uploadSignatureSchema } from "../schemas/upload.schema.js";
import { authenticated } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();

router.post("/signature", authenticated, validate({ body: uploadSignatureSchema }), getUploadSignature);

export default router;
