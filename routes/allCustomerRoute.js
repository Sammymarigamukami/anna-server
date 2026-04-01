
import express from 'express';
import { getAllCustomers } from '../controllers/customerController.js';
import authSeller from '../middlewares/authSeller.js';


const allCustomerRouter = express.Router();

allCustomerRouter.get('/customers', authSeller, getAllCustomers);

export default allCustomerRouter;