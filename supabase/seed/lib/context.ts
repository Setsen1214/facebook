// Shared state passed between demo seed steps. Each step adds what later steps need.
import type { SeedDb } from "./client.ts";

export type DemoUser = { id: string; key: string; name: string; city: string };
export type DemoBusiness = { id: string; ownerId: string; name: string };

export type SeedCtx = {
  db: SeedDb;
  log: (line: string) => void;
  r: () => number;
  users: DemoUser[];
  businesses: DemoBusiness[];
  posts: { id: string; authorId: string }[];
  teens: DemoUser[];
  parentId: string | null;
};
