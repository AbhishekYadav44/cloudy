import express from 'express';
import { signupController, loginController, refreshTokenController, logOutController } from '../controllers/userControllers.js';


const router = express.Router();

router.post('/register', signupController);
router.post('/login', loginController);
router.post('/refresh', refreshTokenController);
router.post('/logout', logOutController);

export default router; 
