import { NextRequest } from "next/server";
import pool from "@/lib/db";

export type AuditActorType = "SUPER_ADMIN" | "ADMIN" | "PARTNER" | "SYSTEM" | "CUSTOMER";

export async function writeAuditLog(params: {
  actorType: AuditActorType;
  actorId?: number | null;
  action: string;
  entityType: string;
  entityId: string | number;
  oldValues?: any;
  newValues?: any;
  req?: NextRequest;
}) {
  try {
    const ip =
      params.req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      params.req?.headers.get("x-real-ip") ||
      null;
    const ua = params.req?.headers.get("user-agent")?.slice(0, 250) || null;

    await pool.query(
      `INSERT INTO audit_logs (actor_type, actor_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        params.actorType,
        params.actorId ?? null,
        params.action,
        params.entityType,
        String(params.entityId),
        params.oldValues !== undefined ? JSON.stringify(params.oldValues) : null,
        params.newValues !== undefined ? JSON.stringify(params.newValues) : null,
        ip,
        ua,
      ]
    );
  } catch (err) {
    console.error("[audit_logs] Failed to write audit log:", err);
  }
}

export type PartnerNotificationCategory =
  | "NEW_LEAD"
  | "BOOKING_ACCEPTED"
  | "BOOKING_RESCHEDULED"
  | "BOOKING_CANCELLED"
  | "OTP_VERIFICATION"
  | "ESTIMATE_APPROVED"
  | "WORK_COMPLETION"
  | "COMMISSION_DEDUCTION"
  | "WALLET_LOW_BALANCE"
  | "ADMIN_ANNOUNCEMENT";

export async function createPartnerNotification(params: {
  partnerId: number;
  bookingId?: number | null;
  category: PartnerNotificationCategory;
  title: string;
  body: string;
  data?: Record<string, any>;
}) {
  try {
    await pool.query(
      `INSERT INTO partner_notifications (partner_id, booking_id, category, title, body, data_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        params.partnerId,
        params.bookingId ?? null,
        params.category,
        params.title,
        params.body,
        params.data ? JSON.stringify(params.data) : null,
      ]
    );
  } catch (err) {
    console.error("[partner_notifications] Failed to create notification:", err);
  }
}
