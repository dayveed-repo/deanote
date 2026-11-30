// Creates the Atlas Vector Search index that "Ask AI" needs.
//
// vectorStore.ts searches test.embeddingDocuments through an index named
// "default". If that index is missing, every search silently returns nothing.
//
// Usage (from the project root):
//   node scripts/create-vector-index.mjs           shows what it would do
//   node scripts/create-vector-index.mjs --apply   creates the index
import fs from "fs";
import { MongoClient } from "mongodb";

const apply = process.argv.includes("--apply");

for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const definition = {
  name: "default",
  type: "vectorSearch",
  definition: {
    fields: [
      { type: "vector", path: "embedding", numDimensions: 768, similarity: "cosine" },
      { type: "filter", path: "noteId" },
    ],
  },
};

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();

try {
  const collection = client.db("test").collection("embeddingDocuments");
  const existing = await collection.listSearchIndexes().toArray();

  console.log(
    "Existing search indexes:",
    existing.map((i) => `${i.name} (${i.status})`).join(", ") || "none"
  );
  console.log("Index to create:", JSON.stringify(definition));

  if (existing.some((i) => i.name === "default")) {
    console.log('An index named "default" already exists. Nothing to do.');
  } else if (!apply) {
    console.log("Dry run: nothing was created. Re-run with --apply to create it.");
  } else {
    await collection.createSearchIndex(definition);
    console.log("Created. Atlas needs about a minute to build it before searches work.");
  }
} finally {
  await client.close();
}
