import mongoose from "mongoose";

const {Schema} = mongoose;

const paymentSchema = new Schema(
    {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,  // index for faster queries by userId
    },
      orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true,
        unique: true, // one payment per order
    },
      amount: {
        type: Number,
        required: true,
        min: 1,
    },
      status: {
        type: String,
        enum: ["PENDING", "PAID", "FAILED"],
        default: "PENDING",
        index: true,
    },
      merchantRequestId: {
        type: String,
        index: true,
    },
      checkoutRequestId: {
        type: String,
        unique: true,
        sparse: true,
    },
      receiptNumber: {
        type: String,
        unique: true,
        sparse: true,
    },
    },
    { timestamps: true }
)

export default mongoose.models.Payment ||
  mongoose.model("Payment", paymentSchema);