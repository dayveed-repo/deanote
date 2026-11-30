// One-off backfill: re-embed stored note chunks with gemini-embedding-001.
//
// Google retired text-embedding-004, so vectors saved with it can't be
// searched with the new model. The chunk text is already stored, so this only
// replaces the `embedding` field of each chunk (768 dims, same as before).
//
// Usage (from the project root):
//   node scripts/reembed-embeddings.mjs           dry run: embeds, writes nothing
//   node scripts/reembed-embeddings.mjs --apply   saves the new vectors
import fs from "fs";
import { MongoClient } from "mongodb";

const apply = process.argv.includes("--apply");
const MODEL = "gemini-embedding-001";
const DIMENSIONS = 768;
const BATCH = 100;

for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const normalise = (v) => {
  const len = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / len);
};

async function embed(texts) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:batchEmbedContents`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.NEXT_PUBLIC_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${MODEL}`,
          content: { parts: [{ text }] },
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality: DIMENSIONS,
        })),
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`${res.status}: ${data?.error?.message}`);
  return data.embeddings.map((e) => normalise(e.values));
}

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();

try {
  const collection = client.db("test").collection("embeddingDocuments");
  const chunks = await collection
    .find({ text: { $type: "string" } }, { projection: { text: 1 } })
    .toArray();

  console.log(`${chunks.length} chunks found`);

  const updates = [];
  for (let i = 0; i < chunks.length; i += BATCH) {
    const batch = chunks.slice(i, i + BATCH);
    const vectors = await embed(batch.map((c) => c.text));
    batch.forEach((chunk, j) =>
      updates.push({
        updateOne: {
          filter: { _id: chunk._id },
          update: { $set: { embedding: vectors[j] } },
        },
      })
    );
  }

  console.log(`${updates.length} new ${DIMENSIONS}-dim vectors created`);

  if (!apply) {
    console.log("Dry run: nothing was saved. Re-run with --apply to save.");
  } else {
    const result = await collection.bulkWrite(updates);
    console.log(`Saved. Updated ${result.modifiedCount} chunks.`);
  }
} finally {
  await client.close();
}
