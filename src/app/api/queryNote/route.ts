import { queryDocumentEmbedding } from "@/app/lib/aiTransformation";
import { dbConnect } from "@/app/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { query, noteId } = await req.json();

  if (!query || !noteId) {
    return NextResponse.json(
      { error: "Required parameters are missing" },
      { status: 422 }
    );
  }

  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const ingestedEmbedding = await queryDocumentEmbedding(query, noteId);

    let answers = "";

    if (
      !ingestedEmbedding ||
      !ingestedEmbedding.results ||
      !ingestedEmbedding.results.length
    ) {
      return NextResponse.json({ error: "No results found" }, { status: 404 });
    }

    ingestedEmbedding.results.forEach((res) => {
      if (res.content) {
        answers += res.content + "\n";
      }
    });

    if (!answers) {
      return NextResponse.json({ error: "No results found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, answers }, { status: 200 });
  } catch (error) {
    console.error("Error querying note:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Query failed" },
      { status: 500 }
    );
  }
}
