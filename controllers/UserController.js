import User from "../models/User.js";
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
 
  // Register User : /api/user/register
 export const register = async (req, res)=>{
    try {
        const { name, email, password } = req.body;
        if(!name || !email || !password){
            return res.json({success: false, message: 'Missing Details'})
        }
        const existingUser = await User.findOne({email})
        if(existingUser)
            return res.json({success: false, message: 'User already exists'})
        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await User.create({name, email, password: hashedPassword})
        const token = jwt.sign({id: user._id}, process.env.JWT_SECRET, {expiresIn: '7d'});
        res.cookie('token', token, {
            httpOnly: true, // Prevent JavaScript to access cookie
            secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
            maxAge: 7 * 24 * 60 * 60 * 1000, // Cookie expiration time
        })
        return res.json({success: true, user: {email: user.email, name: user.name}})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message:error.message});
    }
}

// Login user: /api/User/login

export const login = async (req, res )=>{
    try {
        const { email, password} = req.body
        if(!email || !password )
            return res.json({success: false, message: 'Email and password are required'});
        const user = await User.findOne({email});
        if(!user){
            return res.json({success: false, message: 'Invalid email or password'});
        }
        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch)
            return res.json({success: false, message: 'Invalid email or password'});
        const token = jwt.sign({id: user._id}, process.env.JWT_SECRET, {expiresIn: '7d'});

        res.cookie('token', token, {
            httpOnly: true, // Prevent JavaScript to access cookie
            secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
            maxAge: 7 * 24 * 60 * 60 * 1000, // Cookie expiration time
        })
        
        return res.json({
            success: true,
            token: token,
            user: {email: user.email, name: user.name}
        })
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message:error.message});
    }
}

// check Auth : /api/user/is-auth

export const isAuth = async (req, res)=>{
    try {
        const userId = req.userId;

        if (!userId) {
            return res.json({ success: false, message: "Not Authorized"});
        }

        const user = await User.findById(userId).select("-password");

        if (!user) {
            return res.json({ success: false, message: "User not found"});
        }
        return res.json({ success: true, user});
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message:error.message});
    }
}

// Logout user : /api/user/logout

export const logout = async (req, res)=>{
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
        });
        return res.json({success: true, message: 'Logged out successfully'})
    }
    catch (error) {
        console.log(error.message("error"));
        res.json({ success: false, message:error.message});
    }
}


export const resetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        // 1. Validate inputs
        if (!email || !newPassword) {
            return res.json({ success: false, message: "Email and new password are required" });
        }

        if (newPassword.length < 6) {
            return res.json({ success: false, message: "Password must be at least 6 characters long" });
        }

        // 2. Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }

        // 3. Check if the new password matches the current password
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.json({ 
                success: false, 
                message: "New password cannot be the same as the old password, please choose another password." 
            });
        }

        // 4. Hash the new password and update
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        return res.json({ success: true, message: "Password updated successfully" });

    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};