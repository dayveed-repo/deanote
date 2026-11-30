import { Embeddings } from "@langchain/core/embeddings";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const BATCH_SIZE = 100; // Gemini's limit per batchEmbedContents call

type TaskKind = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

// Gemini embeddings with a fixed vector size.
//
// Google retired `text-embedding-004` (404). Its replacement,
// `gemini-embedding-001`, returns 3072 numbers by default, but the Atlas
// vector index expects 768. The installed @langchain/google-genai can't set
// `outputDimensionality`, so this calls the REST API directly.
export class GeminiEmbeddings extends Embeddings {
  apiKey: string;
  model: string;
  dimensions: number;

  constructor(options: { apiKey?: string; model?: string; dimensions?: number }) {
    super({});
    this.apiKey = options.apiKey || "";
    this.model = options.model || "gemini-embedding-001";
    this.dimensions = options.dimensions || 768;
  }

  // Shortened vectors are no longer unit length, so normalise them
  private normalise(values: number[]): number[] {
    const length = Math.sqrt(values.reduce((sum, v) => sum + v * v, 0)) || 1;
    return values.map((v) => v / length);
  }

  private async embedBatch(
    texts: string[],
    taskType: TaskKind
  ): Promise<number[][]> {
    const response = await fetch(
      `${API_BASE}/models/${this.model}:batchEmbedContents`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        body: JSON.stringify({
          requests: texts.map((text) => ({
            model: `models/${this.model}`,
            content: { parts: [{ text }] },
            taskType,
            outputDimensionality: this.dimensions,
          })),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `Gemini embeddings failed (${response.status}): ${
          data?.error?.message || response.statusText
        }`
      );
    }

    return data.embeddings.map((e: { values: number[] }) =>
      this.normalise(e.values)
    );
  }

  private async embed(texts: string[], taskType: TaskKind) {
    const vectors: number[][] = [];

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      vectors.push(
        ...(await this.embedBatch(texts.slice(i, i + BATCH_SIZE), taskType))
      );
    }

    return vectors;
  }

  async embedDocuments(documents: string[]): Promise<number[][]> {
    if (!documents.length) return [];
    return this.embed(documents, "RETRIEVAL_DOCUMENT");
  }

  async embedQuery(query: string): Promise<number[]> {
    const [vector] = await this.embed([query], "RETRIEVAL_QUERY");
    return vector;
  }
}
