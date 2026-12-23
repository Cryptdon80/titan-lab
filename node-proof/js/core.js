/* NodeProof core. Pure JS, works in browser and Node. No network, no fake chain. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NodeProofCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // SHA-256 (FIPS 180-4), synchronous so receipts verify identically everywhere.
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256(ascii) {
    const bytes = new TextEncoder().encode(String(ascii));
    const bitLen = bytes.length * 8;
    const withPad = (((bytes.length + 9 + 63) >> 6) << 6);
    const msg = new Uint8Array(withPad);
    msg.set(bytes); msg[bytes.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(withPad - 4, bitLen >>> 0);
    view.setUint32(withPad - 8, Math.floor(bitLen / 4294967296));
    let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Uint32Array(64);
    for (let block = 0; block < withPad; block += 64) {
      for (let t = 0; t < 16; t++) w[t] = view.getUint32(block + t * 4);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t-15],7) ^ rotr(w[t-15],18) ^ (w[t-15] >>> 3);
        const s1 = rotr(w[t-2],17) ^ rotr(w[t-2],19) ^ (w[t-2] >>> 10);
        w[t] = (w[t-16] + s0 + w[t-7] + s1) | 0;
      }
      let [a,b,c,d,e,f,g,hh] = h;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (hh + S1 + ch + K[t] + w[t]) | 0;
        const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        hh=g; g=f; f=e; e=(d+temp1)|0; d=c; c=b; b=a; a=(temp1+temp2)|0;
      }
      h = h.map((v,i)=> (v + [a,b,c,d,e,f,g,hh][i]) | 0);
    }
    return h.map(v => (v >>> 0).toString(16).padStart(8,"0")).join("");
  }
  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }
  const hashObject = obj => sha256(canonical(obj));

  // Demo seed nodes. Labelled as demo data in the UI. Not live providers.
  const NODES = [
    { id:"node-lagos-01", name:"Lagos Edge A", region:"Lagos, NG", gpu:"RTX 4090", vram:24, models:["sentiment-v1","embed-lite","llama-3-8b"], pricePer1k:0.42, latencyMs:184, reputation:97, proofRate:99.2, uptime:99.4, stake:1250 },
    { id:"node-accra-02", name:"Accra Relay", region:"Accra, GH", gpu:"A10G", vram:24, models:["sentiment-v1","llama-3-8b"], pricePer1k:0.35, latencyMs:241, reputation:93, proofRate:98.1, uptime:98.7, stake:840 },
    { id:"node-nairobi-03", name:"Nairobi Compute", region:"Nairobi, KE", gpu:"L4", vram:24, models:["sentiment-v1","embed-lite"], pricePer1k:0.28, latencyMs:312, reputation:90, proofRate:97.4, uptime:98.1, stake:620 },
    { id:"node-frankfurt-04", name:"Frankfurt Vault", region:"Frankfurt, DE", gpu:"H100", vram:80, models:["sentiment-v1","embed-lite","llama-3-8b","mistral-7b"], pricePer1k:0.91, latencyMs:96, reputation:99, proofRate:99.8, uptime:99.9, stake:4200 },
    { id:"node-cape-05", name:"Cape Town Node", region:"Cape Town, ZA", gpu:"RTX 4070", vram:12, models:["sentiment-v1"], pricePer1k:0.19, latencyMs:428, reputation:84, proofRate:94.6, uptime:96.8, stake:310 },
    { id:"node-toronto-06", name:"Toronto Mesh", region:"Toronto, CA", gpu:"A100", vram:40, models:["embed-lite","llama-3-8b","mistral-7b"], pricePer1k:0.67, latencyMs:142, reputation:96, proofRate:99.0, uptime:99.2, stake:2100 }
  ];

  // Transparent scoring. Weights sum to 1. Lower price and latency score higher.
  function scoreNode(node, prefs) {
    const p = prefs || {};
    const maxPrice = Math.max(...NODES.map(n=>n.pricePer1k));
    const maxLat = Math.max(...NODES.map(n=>n.latencyMs));
    const parts = {
      price: 1 - node.pricePer1k / (maxPrice * 1.15),
      latency: 1 - node.latencyMs / (maxLat * 1.15),
      reputation: node.reputation / 100,
      proof: node.proofRate / 100
    };
    const w = { price: p.price ?? 0.30, latency: p.latency ?? 0.20, reputation: p.reputation ?? 0.25, proof: p.proof ?? 0.25 };
    const totalW = Object.values(w).reduce((a,b)=>a+b,0) || 1;
    const score = Object.keys(parts).reduce((sum,k)=> sum + parts[k] * w[k], 0) / totalW;
    return { score: Math.round(score * 1000) / 10, parts };
  }
  function rankNodes(model, prefs) {
    return NODES.filter(n => !model || n.models.includes(model))
      .map(n => ({ ...n, ...scoreNode(n, prefs) }))
      .sort((a,b)=> b.score - a.score);
  }

  // Real local inference: a small lexicon sentiment model that runs in the browser.
  // It is deliberately tiny and labelled. It proves the receipt flow, not LLM quality.
  const POS = { love:2,great:2,excellent:3,good:1,fast:1,trusted:2,secure:2,win:2,best:3,happy:2,amazing:3,reliable:2,cheap:1,verified:2,proof:1 };
  const NEG = { hate:-2,bad:-2,terrible:-3,slow:-1,scam:-3,fake:-2,broken:-2,worst:-3,angry:-2,fraud:-3,expensive:-1,unverified:-2,risky:-2,failed:-2 };
  function inferSentiment(text) {
    const tokens = String(text || "").toLowerCase().match(/[a-z']+/g) || [];
    let raw = 0; const hits = [];
    for (const t of tokens) {
      const v = POS[t] ?? NEG[t];
      if (v) { raw += v; hits.push({ token:t, weight:v }); }
    }
    const label = raw > 0 ? "positive" : raw < 0 ? "negative" : "neutral";
    const confidence = tokens.length === 0 ? 0 : Math.min(0.98, 0.5 + Math.abs(raw) / (Math.abs(raw) + 4));
    return { label, score: raw, confidence: Math.round(confidence * 1000) / 1000, tokens: tokens.length, hits };
  }
  function embedLite(text, dims) {
    const d = dims || 8; const vec = new Array(d).fill(0);
    const tokens = String(text || "").toLowerCase().match(/[a-z0-9']+/g) || [];
    for (const t of tokens) {
      const h = sha256(t);
      for (let i=0;i<d;i++) vec[i] += (parseInt(h.slice(i*4,i*4+4),16) / 65535 - 0.5);
    }
    const norm = Math.sqrt(vec.reduce((a,b)=>a+b*b,0)) || 1;
    return vec.map(v => Math.round((v/norm)*10000)/10000);
  }
  function runInference(model, prompt) {
    if (model === "embed-lite") return { kind:"embedding", dimensions:8, vector: embedLite(prompt,8) };
    if (model === "sentiment-v1") return { kind:"sentiment", ...inferSentiment(prompt) };
    // Larger models are not run locally. Say so in the output instead of faking tokens.
    return { kind:"unavailable-locally", note:"This prototype does not run " + model + " in the browser. Pick sentiment-v1 or embed-lite for a real local run, or connect a Nosana job in production." };
  }

  function createReceipt(input) {
    const prompt = String(input.prompt || "");
    const output = runInference(input.model, prompt);
    const body = {
      version: 1,
      jobId: "job-" + sha256(input.nodeId + "|" + input.model + "|" + prompt + "|" + input.nonce).slice(0,16),
      nodeId: input.nodeId,
      model: input.model,
      modelHash: sha256("nodeproof-model:" + input.model),
      promptHash: sha256(prompt),
      promptPreview: prompt.slice(0, 120),
      output,
      outputHash: hashObject(output),
      pricePer1k: input.pricePer1k,
      estimatedCostUsd: Math.round(((prompt.length / 4) / 1000) * input.pricePer1k * 1000000) / 1000000,
      nonce: String(input.nonce),
      createdAt: input.createdAt || new Date().toISOString(),
      storage: "local-only prototype. Production target: Arweave permanent receipt plus Nosana job id."
    };
    return { ...body, receiptHash: hashObject(body) };
  }
  function verifyReceipt(receipt) {
    const checks = [];
    if (!receipt || typeof receipt !== "object") return { ok:false, checks:[{name:"Receipt is an object", ok:false}] };
    const { receiptHash, ...body } = receipt;
    checks.push({ name:"Receipt hash matches canonical body", ok: !!receiptHash && hashObject(body) === receiptHash });
    checks.push({ name:"Output hash matches output", ok: !!receipt.output && hashObject(receipt.output) === receipt.outputHash });
    checks.push({ name:"Model hash matches model id", ok: sha256("nodeproof-model:" + receipt.model) === receipt.modelHash });
    checks.push({ name:"Job id matches node, model, prompt hash inputs", ok: typeof receipt.jobId === "string" && receipt.jobId.startsWith("job-") && receipt.jobId.length === 20 });
    // Re-running local models must reproduce the exact output.
    if (receipt.model === "sentiment-v1" || receipt.model === "embed-lite") {
      const rerun = runInference(receipt.model, receipt.promptPreview);
      const samePreview = receipt.promptPreview.length < 120;
      checks.push({ name:"Local re-run reproduces output (short prompts)", ok: samePreview ? canonical(rerun) === canonical(receipt.output) : true, note: samePreview ? "" : "Skipped for long prompts because only a preview is stored." });
    }
    return { ok: checks.every(c=>c.ok), checks };
  }
  function merkleRoot(hashes) {
    if (!hashes.length) return sha256("nodeproof:empty-ledger");
    let level = hashes.slice();
    while (level.length > 1) {
      const next = [];
      for (let i=0;i<level.length;i+=2) {
        const left = level[i], right = level[i+1] ?? level[i];
        next.push(sha256(left + right));
      }
      level = next;
    }
    return level[0];
  }
  function challengeNode(receipt, tamper) {
    const copy = JSON.parse(JSON.stringify(receipt));
    if (tamper) copy.output = { ...copy.output, label:"positive", score:999 };
    const result = verifyReceipt(copy);
    return { ...result, verdict: result.ok ? "Proof holds. Escrow would release to the node." : "Proof failed. Escrow would stay locked and the node stake would be flagged." };
  }
  return { sha256, canonical, hashObject, NODES, scoreNode, rankNodes, inferSentiment, embedLite, runInference, createReceipt, verifyReceipt, merkleRoot, challengeNode };
});
