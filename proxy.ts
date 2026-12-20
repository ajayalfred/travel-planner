import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
export function proxy(request: NextRequest) {
  const user = process.env.PLANNER_USER,
    pass = process.env.PLANNER_PASSWORD;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (process.env.VERCEL || user || pass) {
    if (!user || !pass)
      return new NextResponse(
        "Private planner. Configure access before opening this deployment.",
        { status: 503, headers },
      );
    const expected =
      "Basic " + Buffer.from(user + ":" + pass).toString("base64");
    const digest = (s: string) => createHash("sha256").update(s).digest();
    if (
      !timingSafeEqual(
        digest(request.headers.get("authorization") ?? ""),
        digest(expected),
      )
    )
      return new NextResponse("Sign in to your private planner.", {
        status: 401,
        headers: {
          ...headers,
          "WWW-Authenticate":
            'Basic realm="Private travel planner", charset="UTF-8"',
        },
      });
  }
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}
export const config = { matcher: "/:path*" };
