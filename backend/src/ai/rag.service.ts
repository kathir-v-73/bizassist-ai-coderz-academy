import { generateGroundedText } from './geminiClient.js';
import {
  buildRagUserPrompt,
  RAG_NOT_FOUND_ANSWER,
  RAG_SYSTEM_INSTRUCTION,
} from './prompts/rag.prompt.js';
import { retrieveRelevantChunks, type RetrievedChunk } from './retrieval.service.js';

export interface AskBusinessResult {
  answer: string;
  sources: RetrievedChunk[];
  grounded: boolean;
}

export async function askBusiness(businessId: string, question: string): Promise<AskBusinessResult> {
  const chunks = await retrieveRelevantChunks(businessId, question);

  if (chunks.length === 0) {
    return {
      answer: RAG_NOT_FOUND_ANSWER,
      sources: [],
      grounded: false,
    };
  }

  const { text } = await generateGroundedText({
    businessId,
    feature: 'ask_business',
    systemInstruction: RAG_SYSTEM_INSTRUCTION,
    userPrompt: buildRagUserPrompt(question, chunks),
    temperature: 0.1,
  });

  const answer = text.trim() || RAG_NOT_FOUND_ANSWER;
  const grounded = !answer.toLowerCase().includes("don't have this information");

  return {
    answer,
    sources: grounded ? chunks : [],
    grounded,
  };
}
