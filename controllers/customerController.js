import User from "../models/User.js";
import Address from "../models/Address.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Product from "../models/Product.js";

export const getAllCustomers = async (req, res) => {
   try {
    const { search, sortBy } = req.query;

    // 1. Define the Search Filter
    let matchFilter = {};
    if (search) {
      matchFilter = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      };
    }

    // 2. The Aggregation Pipeline
    const customers = await User.aggregate([
      // Filter users by search term first
      { $match: matchFilter },

      // Join with the Orders collection
      {
        $lookup: {
          from: 'orders',       // Must match your MongoDB collection name (usually plural)
          localField: '_id',    // User's ID
          foreignField: 'userId', // userId in Order model (note: your model uses String, this handles cast)
          as: 'userOrders'
        }
      },

      // Calculate stats for each user
      {
        $project: {
          name: 1,
          email: 1,
          // Your User model has no phone, so we'll return a placeholder or skip
          totalOrders: { $size: '$userOrders' },
          totalSpent: { $sum: '$userOrders.amount' }
        }
      },

      // Handle Sorting
      {
        $sort: {
          [sortBy === 'totalOrders' || sortBy === 'totalSpent' ? sortBy : 'name']: 
          sortBy === 'name' ? 1 : -1
        }
      }
    ]);

    // 3. Calculate Global Stats for the top cards
    const globalStats = {
      totalRevenue: customers.reduce((sum, c) => sum + c.totalSpent, 0),
      avgOrders: customers.length > 0 
        ? (customers.reduce((sum, c) => sum + c.totalOrders, 0) / customers.length).toFixed(1)
        : 0,
      avgSpent: customers.length > 0 
        ? (customers.reduce((sum, c) => sum + c.totalSpent, 0) / customers.length).toFixed(2)
        : 0
    };

    res.json({ customers, stats: globalStats });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
}

export const getCustomerById = async (req, res) => {
  try {
    const { id: userId } = req.params; // or req.query depending on route structure

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Customer ID is required",
      });
    }

    // 1. Fetch user base details (excluding sensitive fields like password)
    const user = await User.findById(userId).select("-password").lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // 2. Fetch User Addresses, Orders, and Payments in parallel for efficiency
    const [addresses, orders, payments] = await Promise.all([
      Address.find({ userId }).sort({ createdAt: -1 }).lean(),
      Order.find({ userId })
        .populate({
          path: "items.product",
          model: Product,
          select: "name images price category",
        })
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ userId }).sort({ createdAt: -1 }).lean(),
    ]);

    // 3. Compute Admin Summary Statistics for this specific user
    const stats = orders.reduce(
      (acc, order) => {
        acc.totalOrders += 1;
        acc.totalSpent += order.amount || 0;
        if (order.isPaid) acc.paidOrders += 1;
        if (order.status === "delivered") acc.deliveredOrders += 1;
        return acc;
      },
      {
        totalOrders: 0,
        totalSpent: 0,
        paidOrders: 0,
        deliveredOrders: 0,
      }
    );

    // 4. Return complete profile
    return res.status(200).json({
      success: true,
      data: {
        customer: user,
        stats: {
          ...stats,
          avgOrderValue: stats.totalOrders
            ? (stats.totalSpent / stats.totalOrders).toFixed(2)
            : "0.00",
        },
        addresses,
        orders,
        payments,
      },
    });
  } catch (error) {
    console.error("Error fetching customer details:", error);
    return res.status(500).json({
      success: false,
      message: "Server error fetching customer details",
      error: error.message,
    });
  }
};