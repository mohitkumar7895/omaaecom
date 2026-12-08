import { NextRequest, NextResponse } from "next/server";
import { requirePartner } from "@/lib/partner/auth";
import { getPartnerSystemSettings } from "@/lib/partner/settings";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const settings = await getPartnerSystemSettings();
  return NextResponse.json({
    success: true,
    company_name: "OMAA Company",
    google_review_qr_url: settings.google_review_qr_url,
    google_review_page_url: settings.google_review_page_url || "https://g.page/r/omaa-company/review",
    note: "Official OMAA Company Google Review QR — show to customer after service completion.",
  });
}
