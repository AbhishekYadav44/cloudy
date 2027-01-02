import { Router } from "express";
import { authMiddleware } from "../middlewares/authmiddleware.js";
import { getTrashController } from "../controllers/trashController.js";


const router = Router();

router.get("/", authMiddleware , getTrashController);

export default router;