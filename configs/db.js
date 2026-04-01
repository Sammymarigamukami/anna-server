import mongoose from "mongoose";
import dotenv from "dotenv";

const connectDB = async ()=>{
    try{
        mongoose.connection.on('connected', ()=> console.log("Database Connected"));
        await mongoose.connect(`${process.env.MONGODB_URL}/veggiescart`)
    } catch (error) {
        console.error("MongoDB connection error:", error.message)
    }
}

export default connectDB;