import express from 'express';
import authSeller from '../middlewares/authSeller.js';
import { addProduct, changeStock, productById, productList } from '../controllers/productController.js';
import { upload } from '../configs/multer.js';

const productRouter = express.Router();

// Add product (with images upload)
productRouter.post('/add', authSeller, upload.array("images", 5), addProduct);

// Get all products
productRouter.get('/list', productList);

// Get product by ID
productRouter.get('/:id', productById);

// Change stock
productRouter.post('/stock', authSeller, changeStock);

export default productRouter;
