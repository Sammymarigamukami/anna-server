

// Update USer cartData  : /api/cart/update

import User from "../models/User.js";

export const updateCart = async (req, res)=> {
    try {
        const userid = req.userId;
        console.log(" UserID from auth middleware:", userid);
        const { cartItems } = req.body;
        if (!userid || !cartItems) {
            return res.json({ success: false, message: "Missing user or cartItems"});
        }
        console.log(" Recieved body:", req.body);

        await User.findByIdAndUpdate(userid, { cartItems});
        res.json({ success: true, message: "Cart updated successfully"});
    } catch (error) {
        console.error("Error updating cart:", error);   
        res.json({ success: false, message: error.message})
    }
}