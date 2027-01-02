import { Router } from "express";
import { authMiddleware } from "../middlewares/authmiddleware.js";
import { getTrashController,restoreFolderController } from "../controllers/trashController.js";



const router = Router();

router.get("/", authMiddleware, getTrashController);
router.post("/folders/:folderId/restore",authMiddleware,restoreFolderController);

export default router;