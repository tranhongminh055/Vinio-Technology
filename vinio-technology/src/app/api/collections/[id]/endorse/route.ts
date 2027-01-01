import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để Endorse Bộ sưu tập." }, { status: 401 });
  }

  const { id } = await context.params;
  const updated = await prisma.collection.update({
    where: { id },
    data: { endorsementCount: { increment: 1 } },
    select: { endorsementCount: true },
  });

  return NextResponse.json({ endorsementCount: updated.endorsementCount });
}

