import { handleVercel } from "./_proof.mjs";

export default function handler(req, res) {
  return handleVercel(req, res, { build: "Age", slug: "age", repo: "Cryptdon80/titan-lab" });
}
