import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { getDocument } from "@/lib/documents";
import { getCurrentUser } from "@/lib/session";
import { DocumentEditor } from "../../ui/document-editor";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  try {
    const document = await getDocument(await getDb(), user.id, (await params).id);
    return <DocumentEditor initialDocument={document} />;
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
}
