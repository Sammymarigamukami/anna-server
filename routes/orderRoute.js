import express from 'express';
import authUser from '../middlewares/authUser.js';
import { dashboardStats, deleteOrder, getAllOrders, getUserOrders, placeOrderCOD, updateOrderStatus } from '../controllers/orderController.js';
import authSeller from '../middlewares/authSeller.js';


const orderRouter = express.Router();

orderRouter.post('/cod', authUser, placeOrderCOD);
orderRouter.get('/user', authUser, getUserOrders);
orderRouter.get('/all-orders', authSeller, getAllOrders);
orderRouter.put('/update/:orderId', authSeller, updateOrderStatus);
orderRouter.delete('/delete/:orderId', authSeller, deleteOrder);
orderRouter.get('/dashboard-stats', authSeller, dashboardStats);

export default orderRouter;