import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      reputationPoints: user.reputationPoints,
      badges: safeJsonParse<string[]>(user.badgesJson, []),
    },
  });
}

