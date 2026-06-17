import { json, methodNotAllowed } from "./lib/http.js";
import { getBooking, publicBooking } from "./lib/data.js";

export default async (req) => {
  if (req.method !== "GET") return methodNotAllowed();
  const id = new URL(req.url).searchParams.get("bookingId");
  const booking = await getBooking(id);
  if (!booking) return json({ error: "Booking not found" }, 404);
  return json({ booking: publicBooking(booking) });
};
