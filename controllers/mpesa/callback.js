import Order from "../../models/Order.js";
import Payment from "../../models/Payment.js";
import Notification from "../../models/Notification.js";

export async function handleStkPushCallback(req, res) {
    try {
        const { Body } = req.body;
        console.log("Received STK Push callback:", JSON.stringify(Body, null, 2));

        if (!Body || !Body.stkCallback) {
            return res.status(400).json({ success: false, message: "Invalid callback data" });
        }

        const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;

        // 1. Find the pending payment by CheckoutRequestID
        const payment = await Payment.findOne({ checkoutRequestId: CheckoutRequestID });

        if (!payment) {
            console.error(`Payment not found for CheckoutRequestID: ${CheckoutRequestID}`);
            return res.status(404).json({ success: false, message: "Payment record not found" });
        }

        if (ResultCode === 0) {
            // SUCCESSFUL PAYMENT
            const metadataItems = CallbackMetadata.Item;
            const receiptNumber = metadataItems.find(item => item.Name === "MpesaReceiptNumber")?.Value;

            // 2. Update Payment Status
            payment.status = "PAID";
            payment.receiptNumber = receiptNumber;
            await payment.save();

            // 3. Update Order Status
            await Order.findByIdAndUpdate(payment.orderId, {
                isPaid: true,
                status: "Processing"
            });

            // 4. Send Notification to User
            await Notification.create({
                userId: payment.userId,
                title: "Payment Received! 🎉",
                message: `Your payment of KES ${payment.amount} for Order #${payment.orderId} was successful. M-Pesa Receipt: ${receiptNumber}.`,
                type: "PAYMENT",
                link: `/orders/${payment.orderId}`
            });

            console.log(`Payment Successful: Order ${payment.orderId} updated.`);
        } else {
            // FAILED OR CANCELLED PAYMENT (ResultCode 1032 = user cancelled)
            payment.status = "FAILED";
            await payment.save();

            await Order.findByIdAndUpdate(payment.orderId, {
                status: "Cancelled"
            });

            // 4. Send Failure Notification to User
            const failureReason = ResultCode === 1032 ? "Payment was cancelled." : (ResultDesc || "Transaction failed.");

            await Notification.create({
                userId: payment.userId,
                title: "Payment Failed ❌",
                message: `Payment for Order #${payment.orderId} could not be processed. Reason: ${failureReason}`,
                type: "PAYMENT",
                link: `/orders/${payment.orderId}`
            });

            console.log(`Payment Failed: Code ${ResultCode} for CheckoutID ${CheckoutRequestID}`);
        }

        // Return 200 OK to Safaricom Daraja
        return res.status(200).json({ success: true, message: "Callback processed successfully" });

    } catch (error) {
        console.error("Error handling STK Push callback:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}