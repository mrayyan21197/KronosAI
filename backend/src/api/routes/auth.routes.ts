import { Router } from 'express';
import {
  login,
  logout,
  me,
  signup,
} from '../controllers/auth.controller';
import { authenticate } from '../../middleware/auth.middleware';

const authRouter = Router();

authRouter.post('/signup', signup);
authRouter.post('/login', login);
authRouter.post('/logout', authenticate, logout);
authRouter.get('/me', authenticate, me);

export default authRouter;
