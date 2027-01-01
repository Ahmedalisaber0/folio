import { NextResponse } from "next/server";
import type { z } from "zod";
import { AppError } from "./errors";

/** Runs a route handler and turns failures into consistent `{ error }` JSON. */
export async function respond(handler: () => Promise<unknown>, status = 200): Promise<NextResponse> {
  try {
    return NextResponse.json((await handler()) ?? { ok: true }, { status });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body = await request.json().catch(() => {
    throw new AppError(400, "The request body isn't valid JSON.");
  });
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError(400, result.error.issues[0].message);
  return result.data;
}
