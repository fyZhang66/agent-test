import "dotenv/config";
import "cheerio";
import {CheerioWebBaseLoader} from "@langchain/community/document_loaders/web/cheerio";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const cheerioLoader = new CheerioWebBaseLoader(
    "https://developers.openai.com/codex",
    {
        selector: "#mainContent p"
    }
)

const documents = await cheerioLoader.load();

const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 400,
    chunkOverlap: 50,
    separators: ["\n\n", "\n", ". ", " ", ""]
});

const splitDocs = await textSplitter.splitDocuments(documents);

console.log(splitDocs);

// console.log(documents);