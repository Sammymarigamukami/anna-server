import jwt from "jsonwebtoken";

const authUser = async (req, res, next) => {
    const token = req.cookies.token; // ✅ get the token

    if (!token) {
        return res.json({ success: false, message: "Not Authorized" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.id) {                     
            req.userId = decoded.id; // ✅ safer than putting in req.body
            return next();
        } else {
            return res.json({ success: false, message: "Not Authorized" });
        }
    } catch (error) {
        console.error("JWT verification failed:", error.message);
        return res.json({ success: false, message: "Not Authorized" });
    }
};

export default authUser;
