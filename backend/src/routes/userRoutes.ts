import express from 'express';
import { signupController, loginController, refreshTokenController } from '../controllers/userControllers.js';


const router = express.Router();

router.post('/register', signupController);
router.post('/login', loginController);
router.post('/refresh', refreshTokenController);

export default router; 
// 93e481d24b2ef7db962531af59711d39e76cd3adde934ca2630d531f344a566a