import dotenv from "dotenv";
import fetch from "node-fetch";
dotenv.config();


/**
 * Returns the correct Daraja API base URL depending on environment.
 * Uses DARAJA_ENV ("production" or "sandbox") to determine endpoint.
 * WARNING: Any value other than "production" defaults to sandbox.
 */
export const darajaBase =
  process.env.DARAJA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
/**
 * Generates an M-Pesa compliant timestamp in format: YYYYMMDDHHMMSS.
 * This timestamp must match the one used when building the STK password.
 */
export function mpesaTimestamp() {
  const now = new Date();
  return (
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0") +
    String(now.getHours()).padStart(2, "0") +
    String(now.getMinutes()).padStart(2, "0") +
    String(now.getSeconds()).padStart(2, "0")
  );
}

/**
 * Builds the STK Push password required by Daraja.
 * Password = Base64(shortcode + passkey + timestamp).
 * The timestamp must be the same one sent in the STK request body.
 */
export function buildStkPassword(shortcode, passkey, timestamp) {
  return Buffer.from(shortcode + passkey + timestamp).toString("base64");
}

/**
 * Normalizes Kenyan phone numbers to international format (2547XXXXXXXX).
 * Converts:
 *  - +2547XXXXXXXX → 2547XXXXXXXX
 *  - 07XXXXXXXX → 2547XXXXXXXX
 * Assumes Safaricom-style mobile numbers.
 */
export function normalizeMsisdn(phone) {
  let msisdn = phone.trim();

  if (msisdn.startsWith("+")) {
    msisdn = msisdn.substring(1); // remove "+"
  }
  if (msisdn.startsWith("0")) {
    msisdn = "254" + msisdn.substring(1); // convert 07XX → 2547XX
  }

  // At this point, it should always be 2547XXXXXXXX
  return msisdn;
}

/**
 * Requests OAuth access token from Daraja using consumer credentials.
 * Sends Basic Auth header with Base64(consumerKey:consumerSecret).
 * Returns access_token string used in Authorization: Bearer header.
 */
export async function getAccessToken() {
  const res = await fetch(`${darajaBase}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          process.env.DARAJA_CONSUMER_KEY + ":" + process.env.DARAJA_CONSUMER_SECRET
        ).toString("base64"),
    },
  });

  const data = await res.json();
  console.log("Access token response:", data);
  return data.access_token;
}