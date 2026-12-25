import express from 'express';
import { signupController, loginController, refreshTokenController } from '../controllers/userControllers.js';


const router = express.Router();

router.post('/register', signupController);
router.post('/login', loginController);
router.post('/refresh', refreshTokenController);

export default router; 