import { json, methodNotAllowed, readBody, cleanString, safeError } from "./lib/http.js";
import { getSettings, validateStay, quoteStay, newBookingId, acquireStay, saveBooking, publicBooking, publicError } from "./lib/data.js";

export default async (req) => {
  if (req.method !== "POST") return methodNotAllowed();
  try {
    const body = await readBody(req);
    const settings = await getSettings();
    const checkIn = cleanString(body.checkIn, 10), checkOut = cleanString(body.checkOut, 10);
    const guests = Number(body.guests);
    validateStay(checkIn, checkOut, guests, settings);
    const fullName = cleanString(body.fullName, 100);
    const email = cleanString(body.email, 160).toLowerCase();
    const phone = cleanString(body.phone, 60);
    if (!fullName || !/^\S+@\S+\.\S+$/.test(email) || !phone) throw publicError("Please enter valid guest details", 400);
    const paymentMethod = ["paypal", "nlb"].includes(body.paymentMethod) ? body.paymentMethod : "paypal";
    const id = newBookingId();
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + settings.holdMinutes * 60000).toISOString();
    await acquireStay(checkIn, checkOut, id, expiresAt, "HOLD");
    const booking = {
      id, type: "BOOKING", status: "PENDING_PAYMENT", paymentStatus: "PENDING",
      paymentMethod, checkIn, checkOut, guests,
      fullName, email, phone,
      country: cleanString(body.country, 100), notes: cleanString(body.notes, 1000), language: body.language === "mk" ? "mk" : "en",
      quote: quoteStay(checkIn, checkOut, settings), createdAt, updatedAt: createdAt, expiresAt,
      payment: null,
    };
    const saved = await saveBooking(booking, { onlyIfNew: true });
    if (!saved.modified) throw publicError("Could not create booking", 500);
    return json({ booking: publicBooking(booking) }, 201);
  } catch (error) { return safeError(error); }
};
