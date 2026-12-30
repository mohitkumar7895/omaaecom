import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { RatingRecord } from "../../rate/[code]/route";

const DATA_FILE = path.join(process.cwd(), "data", "ratings.json");
const DEFAULT_GOOGLE_URL = "https://g.page/r/Cboe2hJIQuEoEAE/review";

interface Store {
  googleReviewUrl: string;
  records: Record<string, RatingRecord>;
}

function readStore(): Store {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch {}
  return { googleReviewUrl: DEFAULT_GOOGLE_URL, records: {} };
}

function writeStore(store: Store) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function GET(req: NextRequest) {
  const store = readStore();
  const statusFilter = req.nextUrl.searchParams.get("status");
  let list = Object.values(store.records);
  if (statusFilter && statusFilter !== "All") {
    list = list.filter((r) => r.status === statusFilter);
  }
  const lowRatedCount = Object.values(store.records).filter(
    (r) => typeof r.rating === "number" && r.rating <= 3
  ).length;
  return NextResponse.json({
    googleReviewUrl: store.googleReviewUrl || DEFAULT_GOOGLE_URL,
    lowRatedCount,
    records: list,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const store = readStore();

  if (body.action === "set_google_url" && typeof body.googleReviewUrl === "string") {
    store.googleReviewUrl = body.googleReviewUrl.trim() || DEFAULT_GOOGLE_URL;
    writeStore(store);
    return NextResponse.json({ ok: true, googleReviewUrl: store.googleReviewUrl });
  }

  const jobId = String(body.jobId || "").trim();
  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  let rec = Object.values(store.records).find((r) => r.jobId === jobId);
  if (!rec) {
    const code = crypto.randomBytes(4).toString("hex");
    rec = {
      code,
      jobId,
      customerName: String(body.customerName || "Customer"),
      customerMobile: String(body.customerMobile || ""),
      serviceName: String(body.serviceName || "Service"),
      partnerName: String(body.partnerName || "OMAA Partner"),
      completedAt: String(body.completedAt || new Date().toISOString()),
      status: "Not Sent",
    };
    store.records[code] = rec;
  }

  if (body.action === "mark_sent") {
    if (rec.status === "Not Sent") rec.status = "Sent";
    rec.sentAt = new Date().toISOString();
    rec.sentChannel = body.channel || "WhatsApp";
    rec.sentBy = String(body.adminName || "Admin");
  } else if (body.action === "mark_review_received") {
    rec.status = "Review Received";
  }

  writeStore(store);
  return NextResponse.json({
    ok: true,
    record: rec,
    ratingLink: `https://omaacompany.com/rate/${rec.code}`,
  });
}
