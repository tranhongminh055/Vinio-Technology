import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để bình luận." }, { status: 401 });
  }

  const { id: modId } = await context.params;
  const body = (await req.json()) as { content?: string };
  const content = (body.content || "").trim();

  if (content.length < 2) {
    return NextResponse.json({ error: "Nội dung bình luận quá ngắn." }, { status: 400 });
  }

  const post = await prisma.modPost.create({
    data: {
      modId,
      authorId: user.id,
      content,
    },
    include: {
      author: { select: { id: true, username: true, displayName: true, role: true, badgesJson: true } },
    },
  });

  return NextResponse.json({ post }, { status: 201 });
}

