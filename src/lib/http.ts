import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (request: Request, context: Ctx) => Promise<Response> | Response;

export function apiRoute(handler: Handler): Handler {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof ZodError) {
        const message = error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
        return NextResponse.json({ error: message }, { status: 400 });
      }
      // Prisma unique/not-found
      const err = error as { code?: string; meta?: { target?: string[] } };
      if (err?.code === "P2002") {
        const target = err.meta?.target?.join(", ") ?? "field";
        return NextResponse.json({ error: `A record with this ${target} already exists.` }, { status: 409 });
      }
      if (err?.code === "P2025") {
        return NextResponse.json({ error: "Record not found." }, { status: 404 });
      }
      console.error("API error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}

export async function parseBody<T>(request: Request, schema: { parse: (v: unknown) => T }): Promise<T> {
  let body: unknown;
  try { body = await request.json(); } catch { throw new HttpError(400, "Invalid JSON body"); }
  return schema.parse(body);
}
