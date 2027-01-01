import { beforeEach, describe, expect, it } from "vitest";
import { createEmbeddedDb, type Db } from "@/lib/db";
import {
  createDocument, deleteDocument, getDocument, listDocuments, revokeShare, shareDocument, updateDocument,
} from "@/lib/documents";

const ALICE = "user-alice";
const BOB = "user-bob";
const CAROL = "user-carol";

let db: Db;
let id: string;

// Real SQL against an in-memory Postgres, so constraints and queries are covered too.
beforeEach(async () => {
  db = await createEmbeddedDb();
  ({ id } = await createDocument(db, ALICE, { title: "Plan", content: "<p>Hello</p>" }));
});

const edit = (userId: string, content = "<p>Edited</p>", baseVersion = 1) =>
  updateDocument(db, userId, id, { title: "Plan", content, baseVersion });

describe("sharing", () => {
  it("hides a document from people it isn't shared with", async () => {
    await expect(getDocument(db, BOB, id)).rejects.toMatchObject({ status: 404 });
    await expect(edit(BOB)).rejects.toMatchObject({ status: 404 });
    expect(await listDocuments(db, BOB)).toEqual([]);
  });

  it("lets a viewer read but not edit, share or delete", async () => {
    await shareDocument(db, ALICE, id, { email: "bob@folio.test", role: "viewer" });

    expect(await getDocument(db, BOB, id)).toMatchObject({ access: "viewer", content: "<p>Hello</p>" });
    await expect(edit(BOB)).rejects.toMatchObject({ status: 403 });
    await expect(
      shareDocument(db, BOB, id, { email: "carol@folio.test", role: "viewer" }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(deleteDocument(db, BOB, id)).rejects.toMatchObject({ status: 403 });
    expect((await getDocument(db, ALICE, id)).content).toBe("<p>Hello</p>");
  });

  it("lets an editor edit, but not manage access", async () => {
    await shareDocument(db, ALICE, id, { email: " Bob@Folio.test ", role: "editor" });
    await edit(BOB);

    expect((await getDocument(db, ALICE, id)).content).toBe("<p>Edited</p>");
    expect((await getDocument(db, BOB, id)).shares).toEqual([]);
    await expect(revokeShare(db, BOB, id, BOB)).rejects.toMatchObject({ status: 403 });
  });

  it("separates owned from shared documents in the list", async () => {
    await shareDocument(db, ALICE, id, { email: "bob@folio.test", role: "editor" });
    await createDocument(db, BOB, { title: "Bob's own" });

    const access = Object.fromEntries((await listDocuments(db, BOB)).map((d) => [d.title, d.access]));
    expect(access).toEqual({ Plan: "editor", "Bob's own": "owner" });
  });

  it("changes a role in place and removes access when revoked", async () => {
    await shareDocument(db, ALICE, id, { email: "carol@folio.test", role: "viewer" });
    const shares = await shareDocument(db, ALICE, id, { email: "carol@folio.test", role: "editor" });
    expect(shares).toMatchObject([{ id: CAROL, role: "editor" }]);

    await revokeShare(db, ALICE, id, CAROL);
    await expect(getDocument(db, CAROL, id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects unknown people and sharing with yourself", async () => {
    await expect(
      shareDocument(db, ALICE, id, { email: "nobody@folio.test", role: "viewer" }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      shareDocument(db, ALICE, id, { email: "alice@folio.test", role: "viewer" }),
    ).rejects.toMatchObject({ status: 422 });
  });
});

describe("saving", () => {
  it("rejects a save based on an old version instead of overwriting", async () => {
    await edit(ALICE, "<p>First</p>", 1);
    await expect(edit(ALICE, "<p>Stale</p>", 1)).rejects.toMatchObject({ status: 409 });
    expect(await getDocument(db, ALICE, id)).toMatchObject({ content: "<p>First</p>", version: 2 });
  });

  it("keeps formatting and strips scripts", async () => {
    const rich = "<h1>T</h1><ul><li><p><strong>b</strong> <em>i</em> <u>u</u></p></li></ul>";
    await edit(ALICE, `${rich}<script>alert(1)</script><p onclick="x()">ok</p><a href="javascript:x()">l</a>`);
    const { content } = await getDocument(db, ALICE, id);
    expect(content).toContain(rich);
    expect(content).not.toMatch(/script|onclick/);
  });

  it("names blank titles and treats a malformed id as not found", async () => {
    await updateDocument(db, ALICE, id, { title: "   ", content: "", baseVersion: 1 });
    expect((await getDocument(db, ALICE, id)).title).toBe("Untitled document");
    await expect(getDocument(db, ALICE, "not-a-uuid")).rejects.toMatchObject({ status: 404 });
  });
});
