import express from "express";
import { initializeStkPush } from "../controllers/mpesa/stkpushController.js";
import { handleStkPushCallback } from "../controllers/mpesa/callback.js";
import authUser from "../middlewares/authUser.js";


const paymentRouter = express.Router();

paymentRouter.post('/initiatePayment', authUser, initializeStkPush )
paymentRouter.post('/callback', handleStkPushCallback)

export default paymentRouter;