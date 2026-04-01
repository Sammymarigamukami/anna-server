

import Order from "../../models/Order.js";
import Payment from "../../models/Payment.js";

export async function handleStkPushCallback(req, res) {
    try {
        const { Body } = req.body;
        console.log("Received STK Push callback:", JSON.stringify(Body, null, 2));

        if (!Body || !Body.stkCallback) {
            return res.status(400).json({ success: false, message: "Invalid callback data" });
        }

        const { ResultCode, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;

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
                status: "Order Placed" // Or "Processing" depending on your flow
            });

            console.log(`Payment Successful: Order ${payment.orderId} updated.`);
        } else {
            // FAILED OR CANCELLED PAYMENT (ResultCode 1032 is user cancelled)
            payment.status = "FAILED";
            await payment.save();

            // Optional: Mark order as cancelled or keep it as 'Order Placed' but isPaid: false
            await Order.findByIdAndUpdate(payment.orderId, {
                status: "Cancelled" 
            });

            console.log(`Payment Failed: Code ${ResultCode} for CheckoutID ${CheckoutRequestID}`);
        }

        // Daraja expects a 200 OK response to stop retrying the callback
        return res.status(200).json({ success: true, message: "Callback processed successfully" });

    } catch (error) {
        console.error("Error handling STK Push callback:", error);
        // Still return 200 to Safaricom if it's a data error to prevent infinite retries
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}