import { getDb } from "@/lib/db";
import { revokeShare } from "@/lib/documents";
import { respond } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const DELETE = (
  _request: Request,
  { params }: { params: Promise<{ id: string; userId: string }> },
) =>
  respond(async () => {
    const user = await requireUser();
    const { id, userId } = await params;
    return revokeShare(await getDb(), user.id, id, userId);
  });
