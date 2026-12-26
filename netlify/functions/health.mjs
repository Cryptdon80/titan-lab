import { handleNetlify } from "../../api/_proof.mjs";

export default async (req) =>
  handleNetlify(req, { build: "Age", slug: "age", repo: "Cryptdon80/titan-lab" });

export const config = { path: "/api/health" };
