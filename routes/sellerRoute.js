import express from 'express';
import { sellerLogin, isSellerAuth, sellerLogout } from '../controllers/sellerController.js';
import authSeller from '../middlewares/authSeller.js';

const sellerRouter = express.Router();

sellerRouter.post('/login', sellerLogin);
sellerRouter.get('/is-auth', authSeller, isSellerAuth);  // use auth middleware if needed
sellerRouter.get('/logout', sellerLogout);

export default sellerRouter;   // ✅ export the router, not a single function
