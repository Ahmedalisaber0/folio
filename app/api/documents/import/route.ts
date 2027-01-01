import { getDb } from "@/lib/db";
import { createDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { respond } from "@/lib/http";
import { importFile } from "@/lib/import";
import { requireUser } from "@/lib/session";

export const POST = (request: Request) =>
  respond(async () => {
    const user = await requireUser();
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new AppError(400, "Choose a file to import.");
    const imported = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
    return createDocument(await getDb(), user.id, imported);
  }, 201);
