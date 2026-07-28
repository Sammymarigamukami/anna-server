import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    
    // Fields for password reset flow
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
  },
  { 
    minimize: false, 
    timestamps: true 
  }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;