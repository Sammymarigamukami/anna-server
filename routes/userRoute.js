import express from 'express';
import { register, login, isAuth, logout, resetPassword  } from '../controllers/UserController.js';
import authUser from '../middlewares/authUser.js';
import { sellerLogin, isSellerAuth, sellerLogout} from '../controllers/sellerController.js';


const userRouter = express.Router();

userRouter.post('/register', register)
userRouter.post('/login', login) 
userRouter.get('/is-auth', authUser , isAuth)
userRouter.get('/logout', authUser, logout)
userRouter.post('/sellerLogout', logout)
userRouter.get('/is-auth', authUser, isSellerAuth)
userRouter.post('/reset-password', resetPassword)

export default userRouter