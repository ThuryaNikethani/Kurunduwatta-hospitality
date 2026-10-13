import { readResult } from "@/lib/payments";
import { buildReceiptPdf } from "@/lib/payments/receipt-pdf";

// GET /api/payments/receipt?r=<signed result> - downloads the payment receipt as a PDF.
// Only works for a genuine (signed) successful payment.
export async function GET(request: Request) {
  const result = readResult(new URL(request.url).searchParams.get("r"));
  if (!result || result.status !== "paid" || !result.receipt) {
    return new Response("Receipt not found or link expired.", { status: 404 });
  }

  const pdf = await buildReceiptPdf(result.receipt);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Kurunduwatta-Receipt-${result.reference}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
