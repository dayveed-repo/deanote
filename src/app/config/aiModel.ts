import { GoogleGenAI } from "@google/genai";

// gemini-2.5-flash was retired for new API keys (404). Override with
// NEXT_PUBLIC_GEMINI_MODEL in .env.local when Google retires this one too.
const MODEL = process.env.NEXT_PUBLIC_GEMINI_MODEL || "gemini-3.1-flash-lite";

async function promptAI(prompt: string) {
  const ai = new GoogleGenAI({
    apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY,
  });

  // Answers must come only from the note's own content, so no Google Search
  // tool here. (It also returns 429 on free-tier keys for Gemini 3 models.)
  const config = {
    thinkingConfig: {
      thinkingBudget: -1,
    },
  };

  const contents = [
    {
      role: "user",
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  const response = await ai.models.generateContentStream({
    model: MODEL,
    config,
    contents,
  });
  return response;
}

export default promptAI;
