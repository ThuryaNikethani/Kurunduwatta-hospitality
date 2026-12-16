import { NextResponse } from "next/server";
import { validateEnquiry, type Enquiry } from "@/lib/contact";
import { inbox, sendEmail } from "@/lib/email";
import { enquiryToGuest, enquiryToHotel } from "@/lib/email-templates";
import { site } from "@/lib/site";
import { spamCheckFailed, verifyTurnstile } from "@/lib/turnstile";
import { rateLimit } from "@/lib/rate-limit";
import { requestLanguage, siteI18nFor } from "@/lib/i18n/site-dictionaries";

// POST /api/contact - emails a contact-form enquiry to the villa and a copy to the guest.
export async function POST(request: Request) {
  const limited = rateLimit(request, "contact", 5, 600);
  if (limited) return limited;

  let body: Enquiry & { turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Spam bots fill in hidden fields - pretend success and drop it.
  if (body.website) return NextResponse.json({ status: "received" }, { status: 201 });

  const error = validateEnquiry(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  if (!(await verifyTurnstile(body.turnstileToken, request))) {
    return NextResponse.json({ error: spamCheckFailed }, { status: 400 });
  }

  try {
    await sendEmail({ to: inbox.enquiries(), ...enquiryToHotel(body) });
  } catch (err) {
    console.error("Enquiry email failed", err);
    return NextResponse.json(
      { error: `We couldn't send your message. Please call or WhatsApp us on ${site.phone}.` },
      { status: 502 },
    );
  }

  await sendEmail({ to: body.email, ...enquiryToGuest(body, await siteI18nFor(requestLanguage(request))) }).catch((err) =>
    console.error("Enquiry copy to guest failed", err),
  );

  return NextResponse.json({ status: "received" }, { status: 201 });
}
