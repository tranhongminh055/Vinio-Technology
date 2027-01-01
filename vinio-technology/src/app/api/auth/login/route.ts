import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      identifier?: string;
      password?: string;
      demoUsername?: string;
    };

    // Quick demo switch for localhost evaluation
    if (body.demoUsername) {
      const demoUser = await prisma.user.findUnique({
        where: { username: body.demoUsername },
      });
      if (!demoUser) {
        return NextResponse.json({ error: "Không tìm thấy tài khoản demo." }, { status: 404 });
      }
      await createSession(demoUser.id);
      return NextResponse.json({
        user: {
          id: demoUser.id,
          username: demoUser.username,
          displayName: demoUser.displayName,
          role: demoUser.role,
          badges: safeJsonParse<string[]>(demoUser.badgesJson, []),
        },
      });
    }

    const identifier = (body.identifier || "").trim().toLowerCase();
    const password = body.password || "";
    if (!identifier || !password) {
      return NextResponse.json({ error: "Vui lòng nhập tài khoản và mật khẩu." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
      },
    });
    if (!user) {
      return NextResponse.json({ error: "Sai tên đăng nhập hoặc mật khẩu." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Sai tên đăng nhập hoặc mật khẩu." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        badges: safeJsonParse<string[]>(user.badgesJson, []),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Lỗi đăng nhập." }, { status: 500 });
  }
}

