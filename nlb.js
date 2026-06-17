import { json, methodNotAllowed, readBody, safeError } from "./lib/http.js";
import { getBooking, publicError } from "./lib/data.js";
import { paypalMode, paypalRequest } from "./lib/paypal.js";

export default async (req) => {
  if (req.method !== "POST") return methodNotAllowed();
  try {
    if (paypalMode() === "demo") throw publicError("PayPal credentials are not configured", 503);
    const body = await readBody(req);
    const booking = await getBooking(body.bookingId);
    if (!booking) throw publicError("Booking not found", 404);
    if (booking.status !== "PENDING_PAYMENT" || new Date(booking.expiresAt).getTime() <= Date.now()) throw publicError("Booking hold expired", 409);
    const total = Number(booking.quote.total).toFixed(2);
    const order = await paypalRequest("/v2/checkout/orders", {
      method: "POST",
      requestId: `create-${booking.id}`,
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{ reference_id: booking.id, custom_id: booking.id, description: `Stay ${booking.checkIn} to ${booking.checkOut}`, amount: { currency_code: booking.quote.currency, value: total } }],
        payment_source: { paypal: { experience_context: { user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING", brand_name: "Merdz Spa Apartments" } } },
      }),
    });
    return json({ orderId: order.id });
  } catch (error) { return safeError(error); }
};
