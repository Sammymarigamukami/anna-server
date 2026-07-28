import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["ORDER", "PAYMENT", "SYSTEM", "PROMOTION"],
      default: "SYSTEM",
    },
    link: { type: String, default: "" }, // Optional redirect URL when clicked
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

const Notification =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);

export default Notification;