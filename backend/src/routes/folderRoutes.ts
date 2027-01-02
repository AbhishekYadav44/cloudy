import express from 'express';
import { createDirectory, deleteDirectory, getFolderController, renameDirectory } from '../controllers/folderController.js';
import { authMiddleware } from '../middlewares/authmiddleware.js';

const router = express.Router();

router.get("/", authMiddleware, getFolderController);
router.get("/:id", authMiddleware, getFolderController);
router.post("/:parentDirId", authMiddleware , createDirectory);
router.patch("/:folderId", authMiddleware, renameDirectory);
router.delete("/:folderId", authMiddleware, deleteDirectory);

export default router