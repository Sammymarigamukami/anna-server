import express from "express";
import {
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  sendNotification,
  broadcastNotification,
} from "../controllers/notificationController.js";
import authMiddleware from "../middlewares/authUser.js"; // Ensures req.userId is set

const notificationRouter = express.Router();

// User Routes (Protected)
notificationRouter.get("/", authMiddleware, getUserNotifications);
notificationRouter.patch("/read-all", authMiddleware, markAllAsRead);
notificationRouter.patch("/:id/read", authMiddleware, markAsRead);
notificationRouter.delete("/:id", authMiddleware, deleteNotification);

// Seller / Admin Routes
notificationRouter.post("/send", authMiddleware, sendNotification);
notificationRouter.post("/broadcast", authMiddleware, broadcastNotification);

export default notificationRouter;