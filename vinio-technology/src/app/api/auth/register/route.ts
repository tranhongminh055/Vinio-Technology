import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      displayName?: string;
      email?: string;
      password?: string;
    };

    const username = (body.username || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    const displayName = (body.displayName || username).trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (username.length < 3 || !email.includes("@") || password.length < 6) {
      return NextResponse.json(
        { error: "Username ≥ 3 ký tự (chữ thường/số/_), email hợp lệ và mật khẩu ≥ 6 ký tự." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });
    if (existing) {
      return NextResponse.json({ error: "Username hoặc email đã được sử dụng." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        username,
        displayName,
        email,
        passwordHash,
        role: "CREATOR",
        badgesJson: JSON.stringify(["Thành viên mới"]),
        reputationPoints: 50,
      },
    });

    await createSession(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Lỗi đăng ký tài khoản." }, { status: 500 });
  }
}

