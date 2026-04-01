import Order from "../models/Order.js";
import Product from "../models/product.js";
import User from "../models/User.js";


// Place Order COD : /api/order/cod
export const placeOrderCOD = async (req, res) => {
    try {
        const { items, address, paymentType, amount } = req.body;
        const userId = req.userId; // Provided by authUser middleware

        // Basic validation
        if (!address || !items || items.length === 0) {
            return res.json({ success: false, message: "Address and items are required" });
        }

        // Format the address object into a single string for the Order Schema
        const formattedAddress = `${address.fullName}, ${address.county}, ${address.street}, ${address.city}, ${address.landmark}`;

        // Create the order
        const newOrder = await Order.create({
            userId,
            items,
            amount,
            address: formattedAddress, 
            paymentType,
            status: 'Order Placed',
            isPaid: false,
            date: Date.now() // Good practice to include a timestamp
        });

        // SUCCESS RESPONSE (Required to stop the frontend loading state)
        res.json({ 
            success: true, 
            message: "Order placed successfully!", 
            orderId: newOrder._id 
        });

    } catch (error) {
        console.error("Order Error:", error.message);
        res.json({ success: false, message: error.message });
    }
}

// Get User Orders by User ID : /api/order/user

export const getUserOrders = async (req, res) => {
    try {
        const userId = req.userId; // Verified from authUser middleware
        
        // Removed the $or restriction so pending M-Pesa orders show up
        const orders = await Order.find({ userId })
            .populate("items.product") 
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Get all Orders (for seller / admin) : /api/order/seller

export const getAllOrders = async (req, res) => {
    console.log("Fetching all orders for admin/seller...");

    console.log("Request body:", req.body);
    try {
        // 1. Fetch all orders and pull in User details (name and email)
        // Note: 'userId' matches the field name in your Order schema
        // 'user' matches the model name you used in mongoose.model('user', ...)
        const orders = await Order.find({})
            .populate('userId', 'name email') 
            .sort({ createdAt: -1 }); // Newest orders first

        // 2. (Optional) If you want to attach the detailed Payment document to each order
        // You can use a Promise.all to map through or just rely on the order's isPaid boolean
        
        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });
    } catch (error) {
        console.error("Admin Orders Error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch orders",
            error: error.message
        });
    }
}

export const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        const updatedOrder = await Order.findByIdAndUpdate(
            orderId,
            { status },
            { new: true } 
        );

        if (!updatedOrder) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        res.status(200).json({ success: true, order: updatedOrder });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete an Order
export const deleteOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        await Order.findByIdAndDelete(orderId);
        
        res.status(200).json({ success: true, message: "Order deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const dashboardStats = async (req, res) => {
    try {
        const orderStats = await Order.aggregate([
            {
                $facet: {
                    "totalStats": [
                        {
                            $group: {
                                _id: null,
                                // Summing totalAmount directly so you see data immediately
                                totalSales: { $sum: "$totalAmount" }, 
                                totalOrders: { $count: {} }
                            }
                        }
                    ]
                }
            }
        ]);

        const totalCustomers = await User.countDocuments();
        const lowStockProducts = await Product.countDocuments({ stock: { $lt: 10 } });

        const recentOrders = await Order.find({})
            .populate('userId', 'name') 
            .sort({ createdAt: -1 })
            .limit(5);

        // Safe extraction of aggregation results
        const statsResult = orderStats[0]?.totalStats[0] || { totalSales: 0, totalOrders: 0 };

        res.json({
            success: true,
            stats: {
                totalSales: statsResult.totalSales,
                totalOrders: statsResult.totalOrders,
                totalCustomers,
                lowStockProducts
            },
            recentOrders
        });
    } catch (error) {
        console.error("Dashboard Stats Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}