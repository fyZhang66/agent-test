import "dotenv/config";
import "cheerio";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { CheerioWebBaseLoader } from "@langchain/community/document_loaders/web/cheerio";

const model = new ChatOpenAI({
  temperature: 0,
  model: process.env.MODEL_NAME,
  apiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL,
  },
});

const embeddings = new OpenAIEmbeddings({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.EMBEDDING_MODEL,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL,
  },
});

const cheerioLoader = new CheerioWebBaseLoader(
  "https://developers.openai.com/codex",
  {
    selector: "#mainContent p",
  },
);

const documents = await cheerioLoader.load();

console.assert(documents.length === 1);
console.log(`Total characters: ${documents[0].pageContent.length}`);

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 400,
  chunkOverlap: 50,
  separators: ["\n\n", "\n", ". ", " ", ""],
});

const splitDocs = await textSplitter.splitDocuments(documents);

console.log(`Chunk file finished, total chunks: ${splitDocs.length}`);

console.log(`saving to vector store...`);

const vectorStore = await MemoryVectorStore.fromDocuments(
  splitDocs,
  embeddings,
);
console.log(`vector store saved!`);

const retriever = vectorStore.asRetriever({ k: 2 });

const questions = ["what codex can do?"];

// RAG
for (const question of questions) {
  console.log("=".repeat(80));
  console.log(`问题: ${question}`);
  console.log("=".repeat(80));

  const retrievealDocs = await retriever.invoke(question);

  const scoredResults = await vectorStore.similaritySearchWithScore(
    question,
    2,
  );

  console.log("\n [retriever results]:");
  retrievealDocs.forEach((doc, idx) => {
    const scoredResult = scoredResults.find(([scoredDoc]) => {
      return scoredDoc.pageContent === doc.pageContent;
    });
    const score = scoredResult ? scoredResult[1] : null;
    const similarity = score !== null ? (1 - score).toFixed(2) : "N/A";

    console.log(`\n[file ${idx + 1}] similarity: ${similarity}\n`);
    console.log(`content: ${doc.pageContent}`);
    if (doc.metadata && Object.keys(doc.metadata).length > 0) {
      console.log(`metadata: ${JSON.stringify(doc.metadata)}`);
    }
  });

  const context = retrievealDocs
    .map((doc, i) => `[file ${i + 1} content]: ${doc.pageContent}`)
    .join("\n\n------\n\n");

  const prompt = `You are a artical read assistant. Based on the following retrieved content to answer question".

artical content:
${context}

question: ${question}

answer:`;

  console.log(`\n[AI answer]:\n`);
  const answer = await model.invoke(prompt);
  console.log(answer.content);
  console.log("\n\n");
}
