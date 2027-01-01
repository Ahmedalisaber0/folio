export type ShareRole = "viewer" | "editor";
export type Access = "owner" | ShareRole;

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  updatedAt: string;
  access: Access;
  ownerName: string;
  shareCount: number;
}

export interface Share extends User {
  role: ShareRole;
}

export interface DocumentDetail {
  id: string;
  title: string;
  content: string;
  version: number;
  updatedAt: string;
  access: Access;
  ownerName: string;
  /** Only the owner sees who else has access. */
  shares: Share[];
}
