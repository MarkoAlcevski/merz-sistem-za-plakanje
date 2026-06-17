import { json, methodNotAllowed, safeError } from "./lib/http.js";
import { getSettings, validateStay, checkAvailability, quoteStay } from "./lib/data.js";

export default async (req) => {
  if (req.method !== "GET") return methodNotAllowed();
  try {
    const url = new URL(req.url);
    const checkIn = url.searchParams.get("checkIn");
    const checkOut = url.searchParams.get("checkOut");
    const guests = url.searchParams.get("guests");
    const settings = await getSettings();
    validateStay(checkIn, checkOut, Number(guests), settings);
    const result = await checkAvailability(checkIn, checkOut);
    return json({ ...result, quote: quoteStay(checkIn, checkOut, settings) }, result.available ? 200 : 409);
  } catch (error) { return safeError(error); }
};
