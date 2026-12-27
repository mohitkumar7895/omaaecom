import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import pool from "@/lib/db";

const ADMIN_JWT_SECRET =
  process.env.JWT_SECRET || "default_secret_please_change_in_env";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const trimmedEmail = String(email).trim().toLowerCase();
    const [rows]: any = await pool.query(
      `SELECT id, name, email, password, role FROM admins WHERE LOWER(email) = ? LIMIT 1`,
      [trimmedEmail]
    );
    const admin = rows?.[0];
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(String(password), admin.password);
    if (!valid) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const secret = new TextEncoder().encode(ADMIN_JWT_SECRET);
    const token = await new SignJWT({
      id: Number(admin.id),
      adminId: Number(admin.id),
      email: admin.email,
      name: admin.name,
      role: admin.role || "super_admin",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("30d")
      .sign(secret);

    return NextResponse.json({
      success: true,
      token,
      admin: {
        id: Number(admin.id),
        name: admin.name,
        email: admin.email,
        role: admin.role || "super_admin",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Login failed" },
      { status: 500 }
    );
  }
}
