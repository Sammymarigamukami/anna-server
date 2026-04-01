import User from "../models/User.js";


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