import Notification from "../models/Notification.js";


// GET /api/notifications
export const getUserNotifications = async (req, res) => {
  try {
    const userId = req.userId; // Populated by auth middleware

    if (!userId) {
      return res.json({ success: false, message: "Not Authorized" });
    }

    // Fetch user notifications sorted by newest first
    const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });

    // Calculate unread count for badge display in UI
    const unreadCount = notifications.filter((item) => !item.isRead).length;

    return res.json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};


// PATCH /api/notifications/:id/read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.json({ success: false, message: "Notification not found" });
    }

    return res.json({ success: true, message: "Marked as read", notification });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// PATCH /api/notifications/read-all
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.userId;

    await Notification.updateMany({ userId, isRead: false }, { isRead: true });

    return res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const deleted = await Notification.findOneAndDelete({ _id: id, userId });

    if (!deleted) {
      return res.json({ success: false, message: "Notification not found" });
    }

    return res.json({ success: true, message: "Notification deleted" });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

export const sendNotification = async (req, res) => {
  try {
    const { userId, title, message, type, link } = req.body;

    if (!userId || !title || !message) {
      return res.json({ success: false, message: "Missing required fields" });
    }

    const notification = await Notification.create({
      userId,
      title,
      message,
      type: type || "SYSTEM",
      link: link || "",
    });

    return res.json({
      success: true,
      message: "Notification sent successfully",
      notification,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};


// POST /api/notifications/broadcast
export const broadcastNotification = async (req, res) => {
  try {
    const { userIds, title, message, type, link } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0 || !title || !message) {
      return res.json({ success: false, message: "Invalid payload or user list empty" });
    }

    const notificationsPayload = userIds.map((uId) => ({
      userId: uId,
      title,
      message,
      type: type || "PROMOTION",
      link: link || "",
    }));

    await Notification.insertMany(notificationsPayload);

    return res.json({
      success: true,
      message: `Broadcast sent to ${userIds.length} users successfully.`,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};