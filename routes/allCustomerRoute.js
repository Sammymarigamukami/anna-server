
import express from 'express';
import { getAllCustomers, getCustomerById } from '../controllers/customerController.js';
import authSeller from '../middlewares/authSeller.js';


const allCustomerRouter = express.Router();

allCustomerRouter.get('/customers', authSeller, getAllCustomers);
allCustomerRouter.get('/customers/:id', authSeller, getCustomerById);

export default allCustomerRouter;