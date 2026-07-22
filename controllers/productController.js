import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import mongoose from "mongoose";
import Product from "../models/Product.js";

// Helper to clean up temp files uploaded by multer on validation failure
const cleanupLocalFiles = (files = []) => {
  files.forEach((file) => {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.error(`Failed to delete temp file at ${file.path}:`, err);
      }
    }
  });
};

// ==========================================
// Add Product : POST /api/product/add
// ==========================================
export const addProduct = async (req, res) => {
  const files = req.files || [];

  try {
    // 1. Parse payload
    if (!req.body.productData) {
      cleanupLocalFiles(files);
      return res.status(400).json({ success: false, message: "Missing productData payload." });
    }

    let parsedData;
    try {
      parsedData = JSON.parse(req.body.productData);
    } catch {
      cleanupLocalFiles(files);
      return res.status(400).json({ success: false, message: "Invalid JSON format in productData." });
    }

    const { name, description, price, offerPrice, category, colors, sizes } = parsedData;

    // 2. Input Validation
    if (!name || !description || price === undefined || !category) {
      cleanupLocalFiles(files);
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields (name, description, price, category).",
      });
    }

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: "Please upload at least one image." });
    }

    // 3. Upload images to Cloudinary
    const imageURLs = await Promise.all(
      files.map(async (file) => {
        try {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: "products",
            resource_type: "image",
          });
          return result.secure_url;
        } finally {
          // Guarantee temp file cleanup whether upload succeeds or fails
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        }
      })
    );

    // 4. Save product to DB
    const product = await Product.create({
      name,
      description,
      category,
      price: Number(price),
      offerPrice: offerPrice ? Number(offerPrice) : Number(price),
      colors: Array.isArray(colors) ? colors : [],
      sizes: Array.isArray(sizes) ? sizes : [],
      images: imageURLs,
    });

    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      product,
    });
  } catch (error) {
    cleanupLocalFiles(files);
    console.error("Error in addProduct:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

// ==========================================
// Get All Products : GET /api/product/list
// ==========================================
export const productList = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, products });
  } catch (error) {
    console.error("Error in productList:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// Get Single Product : GET /api/product/:id
// ==========================================
export const productById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format." });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, product });
  } catch (error) {
    console.error("Error in productById:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// Change Product Stock : POST/PATCH /api/product/stock
// ==========================================
export const changeStock = async (req, res) => {
  try {
    const { id, inStock } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format." });
    }

    if (typeof inStock !== "boolean") {
      return res.status(400).json({ success: false, message: "inStock must be a boolean value." });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { inStock },
      { new: true } // Returns updated document
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Product stock updated successfully",
      product,
    });
  } catch (error) {
    console.error("Error in changeStock:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};