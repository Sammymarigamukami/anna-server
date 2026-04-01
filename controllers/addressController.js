import Address from "../models/Address.js";


// Add Address : /api/address/add
export const addAddress = async (req, res) => {
    try {
        const userId = req.userId;
        const { address } = req.body;
        console.log("Add Address Request Body:", req.body);
        console.log("User ID from auth middleware:", userId);
        if (!address || !userId) {
            return res.json({ success: false, message: "Missing userId or address"});
        }
        await Address.create({ ...address, userId})
        res.json({ success: true, message: "Address Added Successfully" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message});
    }
}

// Get Address : /api/address/get
export const getAddress = async(req, res)=>{
    try {
        const  userId = req.userId;
        const addresses = await Address.find({userId})
        res.json({success: true, addresses})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message:error.message});
    }
}