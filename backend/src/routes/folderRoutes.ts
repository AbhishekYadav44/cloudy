import express from 'express';
import { getFolderController } from '../controllers/folderController.js';
import { authMiddleware } from '../middlewares/authmiddleware.js';

const router = express.Router();

router.get("/", authMiddleware, getFolderController);
router.get("/:id", authMiddleware, getFolderController);

export default router