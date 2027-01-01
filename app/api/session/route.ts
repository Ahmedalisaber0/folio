import { z } from "zod";
import { parseBody, respond } from "@/lib/http";
import { endSession, startSession } from "@/lib/session";

const schema = z.object({ userId: z.string().min(1) });

export const POST = (request: Request) =>
  respond(async () => startSession((await parseBody(request, schema)).userId));

export const DELETE = () => respond(endSession);
