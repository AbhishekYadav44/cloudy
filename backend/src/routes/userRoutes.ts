import express from 'express';
import { signupController, loginController, refreshTokenController, logOutController } from '../controllers/userControllers.js';
import { authMiddleware } from '../middlewares/authmiddleware.js';


const router = express.Router();

router.post('/register', signupController);
router.post('/login', loginController);
router.post('/refresh', refreshTokenController);
router.get("/profile", authMiddleware, (req, res) => {
    return res.status(200).json({
        message: "Authenticated successfully!",
        user: req.user
    });
});

router.post('/logout', logOutController);
export default router; 
