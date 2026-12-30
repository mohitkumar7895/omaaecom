import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "ratings.json");
const DEFAULT_GOOGLE_URL = "https://g.page/r/Cboe2hJIQuEoEAE/review";

export interface RatingRecord {
  code: string;
  jobId: string;
  customerName: string;
  customerMobile?: string;
  serviceName: string;
  partnerName: string;
  completedAt: string;
  status: "Not Sent" | "Sent" | "Link Opened" | "Rated" | "Google Clicked" | "Review Received";
  sentAt?: string;
  sentChannel?: "WhatsApp" | "SMS" | "Copy";
  sentBy?: string;
  rating?: number;
  comment?: string;
  ratedAt?: string;
  googleClickedAt?: string;
}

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
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch {}
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const store = readStore();
  const rec = store.records[code];
  if (!rec) {
    return NextResponse.json({ error: "Rating link not found or expired." }, { status: 404 });
  }
  if (rec.status === "Not Sent" || rec.status === "Sent") {
    rec.status = "Link Opened";
    writeStore(store);
  }
  return NextResponse.json({
    code: rec.code,
    jobId: rec.jobId,
    customerName: rec.customerName,
    serviceName: rec.serviceName,
    partnerName: rec.partnerName,
    completedAt: rec.completedAt,
    status: rec.status,
    rating: rec.rating,
    comment: rec.comment,
    googleReviewUrl: store.googleReviewUrl || DEFAULT_GOOGLE_URL,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = await req.json().catch(() => ({}));
  const store = readStore();
  const rec = store.records[code];
  if (!rec) {
    return NextResponse.json({ error: "Rating link not found." }, { status: 404 });
  }

  if (body.action === "google_clicked") {
    if (rec.status !== "Review Received") {
      rec.status = "Google Clicked";
      rec.googleClickedAt = new Date().toISOString();
      writeStore(store);
    }
    return NextResponse.json({ ok: true, status: rec.status });
  }

  if (rec.rating) {
    return NextResponse.json({ error: "Rating already submitted for this job." }, { status: 409 });
  }

  const stars = Number(body.rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return NextResponse.json({ error: "Please select a rating from 1 to 5 stars." }, { status: 400 });
  }

  rec.rating = stars;
  rec.comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 500) : "";
  rec.ratedAt = new Date().toISOString();
  rec.status = "Rated";
  writeStore(store);

  return NextResponse.json({
    ok: true,
    status: rec.status,
    rating: rec.rating,
    googleReviewUrl: store.googleReviewUrl || DEFAULT_GOOGLE_URL,
  });
}
