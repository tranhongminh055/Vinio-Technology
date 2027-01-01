import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để gửi báo cáo." }, { status: 401 });
  }

  const { id: modId } = await context.params;
  const body = (await req.json()) as { reason?: string; details?: string };
  const reason = ["DMCA", "BROKEN_LINK", "MALWARE", "INCOMPATIBLE", "OTHER"].includes(body.reason || "")
    ? body.reason!
    : "OTHER";
  const details = (body.details || "").trim();

  if (details.length < 8) {
    return NextResponse.json({ error: "Vui lòng mô tả chi tiết lý do báo cáo (≥ 8 ký tự)." }, { status: 400 });
  }

  const report = await prisma.modReport.create({
    data: {
      modId,
      reporterId: user.id,
      reason,
      details,
      status: "OPEN",
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}

