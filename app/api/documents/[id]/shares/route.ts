import { z } from "zod";
import { getDb } from "@/lib/db";
import { shareDocument } from "@/lib/documents";
import { parseBody, respond } from "@/lib/http";
import { requireUser } from "@/lib/session";

const schema = z.object({
  email: z.string().trim().min(1, "Enter an email address."),
  role: z.enum(["viewer", "editor"]),
});

export const PUT = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  respond(async () => {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    return shareDocument(await getDb(), user.id, (await params).id, input);
  });
