import { NextRequest, NextResponse } from "next/server";
import { ok, fail } from "@/lib/supabase/api-response";
import {
  AGENT_BLOG_MAX_BODY_BYTES,
  assertAgentBlogToken,
} from "@/lib/agent-blog";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { publishBlogPost, rejectBlogPost } from "@/lib/blog-publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/agent/blog/review — approve or reject a draft (agent-hub / Telegram).
 * Body: { id: string, action: "approve" | "reject" }
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`agent-blog-review:${ip}`, 30, 60 * 60 * 1000)) {
    return NextResponse.json(
      fail("Too many requests. Try again later.", "RATE_LIMIT_EXCEEDED"),
      { status: 429 },
    );
  }

  const tokenError = assertAgentBlogToken(request);
  if (tokenError) {
    return NextResponse.json(fail(tokenError.message, tokenError.code), {
      status: tokenError.status,
    });
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json(fail("Could not read request body.", "VALIDATION_ERROR"), {
      status: 400,
    });
  }
  if (Buffer.byteLength(raw, "utf8") > AGENT_BLOG_MAX_BODY_BYTES) {
    return NextResponse.json(
      fail(`Payload exceeds ${AGENT_BLOG_MAX_BODY_BYTES} bytes.`, "PAYLOAD_TOO_LARGE"),
      { status: 413 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json(fail("Body must be valid JSON.", "VALIDATION_ERROR"), {
      status: 400,
    });
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return NextResponse.json(fail("Body must be a JSON object.", "VALIDATION_ERROR"), {
      status: 400,
    });
  }

  const body = parsed as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  const action = body.action === "approve" || body.action === "reject" ? body.action : null;
  if (!id || !action) {
    return NextResponse.json(
      fail('id and action ("approve"|"reject") are required.', "VALIDATION_ERROR"),
      { status: 400 },
    );
  }

  if (action === "approve") {
    const published = await publishBlogPost(id);
    if (!published) {
      return NextResponse.json(
        fail("Draft not found or already handled.", "NOT_FOUND"),
        { status: 404 },
      );
    }
    return NextResponse.json(ok({ action: "approve", ...published }));
  }

  const rejected = await rejectBlogPost(id);
  if (!rejected) {
    return NextResponse.json(
      fail("Draft not found or already handled.", "NOT_FOUND"),
      { status: 404 },
    );
  }
  return NextResponse.json(ok({ action: "reject", ...rejected }));
}
