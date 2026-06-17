import { json, methodNotAllowed, readBody, safeError } from "./lib/http.js";
import { demoAllowed } from "./lib/auth.js";
import { getBooking, saveBooking, confirmStay, publicBooking, publicError } from "./lib/data.js";
import { sendConfirmation } from "./lib/email.js";

export default async (req) => {
  if (req.method !== "POST") return methodNotAllowed();
  try {
    if (!demoAllowed()) throw publicError("Demo payments are disabled", 403);
    const body = await readBody(req);
    const booking = await getBooking(body.bookingId);
    if (!booking) throw publicError("Booking not found", 404);
    if (booking.status === "CONFIRMED") return json({ booking: publicBooking(booking) });
    if (new Date(booking.expiresAt).getTime() <= Date.now()) throw publicError("Booking hold expired", 409);
    await confirmStay(booking);
    booking.status = "CONFIRMED";
    booking.paymentStatus = "PAID_DEMO";
    booking.updatedAt = new Date().toISOString();
    booking.expiresAt = null;
    booking.payment = { provider: body.provider === "nlb" ? "nlb" : "paypal", mode: "demo", transactionId: `DEMO-${crypto.randomUUID()}`, paidAt: booking.updatedAt };
    await saveBooking(booking);
    await sendConfirmation(booking).catch(console.error);
    return json({ booking: publicBooking(booking) });
  } catch (error) { return safeError(error); }
};
