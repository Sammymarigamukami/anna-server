import Order from "../../models/Order.js"; // Adjust paths as needed
import Payment from "../../models/Payment.js";
import { buildStkPassword, darajaBase, getAccessToken, mpesaTimestamp, normalizeMsisdn } from "../../utils/mpesa.js";

export async function initializeStkPush(req, res) {
    try {
        const { phone, amount, items, paymentType } = req.body;
        console.log("STK Push Request Body:", req.body);
        const userId = req.userId; // Assuming you have user authentication middleware that sets req.userId
        console.log("User ID from auth middleware:", userId);
        const formattedAddress = `${req.body.address.fullName}, ${req.body.address.county}, ${req.body.address.street}, ${req.body.address.city}, ${req.body.address.landmark}`;
        if (!phone || !amount || !userId) {
            return res.json({ success: false, message: "Missing required fields" });
        }

        // 1. Generate local data
        const timestamp = mpesaTimestamp();
        const shortcode = process.env.DARAJA_SHORTCODE;
        const passkey = process.env.DARAJA_PASSKEY;
        const password = buildStkPassword(shortcode, passkey, timestamp);
        
        const token = await getAccessToken();
        if (!token) throw new Error("Failed to obtain access token");

        // 2. Hit Daraja API
        const stkResponse = await fetch(`${darajaBase}/mpesa/stkpush/v1/processrequest`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                BusinessShortCode: shortcode,
                Password: password,
                Timestamp: timestamp,
                TransactionType: "CustomerPayBillOnline",
                Amount: Math.round(Number(amount)), // Ensure integer
                PartyA: normalizeMsisdn(phone),
                PartyB: shortcode,
                PhoneNumber: normalizeMsisdn(phone),
                CallBackURL: `${process.env.BASE_URL}/api/stkpush/callback`,
                AccountReference: `Order-${Date.now()}`,
                TransactionDesc: 'Payment for goods',
            })
        });

        const data = await stkResponse.json();

        // 3. If Daraja accepted the request, save to DB
        if (data.ResponseCode === "0") {
            
            // Create the Order first
            const newOrder = await Order.create({
                userId,
                items,
                amount: Number(amount),
                address: formattedAddress, // You may want to implement a function to format the address based on items
                paymentType,
                status: 'Order Placed',
                isPaid: false
            });

            // Create the Payment record linked to the order
            await Payment.create({
                userId,
                orderId: newOrder._id,
                amount: Number(amount),
                status: "PENDING",
                merchantRequestId: data.MerchantRequestID,
                checkoutRequestId: data.CheckoutRequestID
            });

            return res.json({
                success: true,
                orderId: newOrder._id,
                merchantRequestID: data.MerchantRequestID,
                checkoutRequestID: data.CheckoutRequestID,
                customerMessage: data.CustomerMessage
            });
        } else {
            return res.json({ 
                success: false, 
                message: data.CustomerMessage || "STK Push failed to trigger" 
            });
        }

    } catch (error) {
        console.error("STK Push Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}