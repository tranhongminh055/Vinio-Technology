import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const gameId = req.nextUrl.searchParams.get("gameId");
  const categories = await prisma.category.findMany({
    where: gameId ? { OR: [{ gameId: null }, { gameId }] } : { gameId: null },
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ categories });
}

