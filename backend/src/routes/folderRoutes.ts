import express from 'express';
import { createDirectory, getFolderController } from '../controllers/folderController.js';
import { authMiddleware } from '../middlewares/authmiddleware.js';

const router = express.Router();

router.get("/", authMiddleware, getFolderController);
router.get("/:id", authMiddleware, getFolderController);
router.post("/:parentDirId", authMiddleware , createDirectory);

export default router