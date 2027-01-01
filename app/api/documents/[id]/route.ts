import { z } from "zod";
import { getDb } from "@/lib/db";
import { deleteDocument, getDocument, updateDocument } from "@/lib/documents";
import { parseBody, respond } from "@/lib/http";
import { requireUser } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  title: z.string(),
  content: z.string(),
  baseVersion: z.number().int().positive(),
});

export const GET = (_request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    return getDocument(await getDb(), user.id, (await params).id);
  });

export const PATCH = (request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    const input = await parseBody(request, updateSchema);
    return updateDocument(await getDb(), user.id, (await params).id, input);
  });

export const DELETE = (_request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    await deleteDocument(await getDb(), user.id, (await params).id);
  });
