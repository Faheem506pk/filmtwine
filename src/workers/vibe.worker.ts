/// <reference lib="webworker" />

// Runs the small "vibe" model in the background so the page stays smooth. The model turns a sentence into numbers,
// and sentences with a similar feel get similar numbers. It runs entirely on the visitor's device: no server, no key.
// The library is loaded from a pinned version on jsDelivr, and the model files from Hugging Face, on first use only.
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js";
import { VIBE_MODEL } from "../lib/vibe-text.mjs";
const MODEL = VIBE_MODEL;

let extractor: ((texts: string[], opts: Record<string, unknown>) => Promise<{ tolist: () => number[][] }>) | null = null;

async function load(report: (p: unknown) => void) {
  if (extractor) return extractor;
  const lib = await import(/* webpackIgnore: true */ LIB);
  lib.env.allowLocalModels = false;
  extractor = await lib.pipeline("feature-extraction", MODEL, { dtype: "q8", progress_callback: report });
  return extractor;
}

self.onmessage = async (e: MessageEvent<{ id: number; type: "load" | "embed"; texts?: string[] }>) => {
  const { id, type, texts } = e.data;
  try {
    const model = await load((p) => self.postMessage({ id, type: "progress", p }));
    if (type === "load") return self.postMessage({ id, type: "ready" });
    const out = await model(texts ?? [], { pooling: "mean", normalize: true });
    self.postMessage({ id, type: "vectors", vectors: out.tolist() });
  } catch (err) {
    self.postMessage({ id, type: "error", message: String(err) });
  }
};

export {};
