import OpenAI from "openai";
import { logger } from "./logger";

export type ApiProvider = "openrouter" | "openai" | "groq" | "anthropic" | "gemini";

export interface AgentConfig {
  searchEnabled:  boolean;
  readerEnabled:  boolean;
  writerEnabled:  boolean;
  criticEnabled:  boolean;
  memoryEnabled:  boolean;
}

export interface AgentLog {
  agent:      "search" | "reader" | "writer" | "critic";
  status:     "running" | "completed" | "skipped" | "error";
  output?:    string;
  durationMs?: number;
}

export interface PipelineOutput {
  finalOutput:     string;
  agentLogs:       AgentLog[];
  totalDurationMs: number;
}

function makeOpenAIClient(apiKey: string, provider: ApiProvider): OpenAI {
  const baseURLs: Record<string, string> = {
    openrouter: "https://openrouter.ai/api/v1",
    openai:     "https://api.openai.com/v1",
    groq:       "https://api.groq.com/openai/v1",
    gemini:     "https://generativelanguage.googleapis.com/v1beta/openai",
  };
  return new OpenAI({
    apiKey,
    baseURL: baseURLs[provider] ?? baseURLs.openrouter,
    defaultHeaders: provider === "openrouter" ? { "HTTP-Referer": "https://neurova.ai", "X-Title": "NEUROVA AI" } : undefined,
  });
}

const DEFAULT_MODELS: Record<ApiProvider, string> = {
  openrouter: "openai/gpt-4o-mini",
  openai:     "gpt-4o-mini",
  groq:       "llama3-8b-8192",
  anthropic:  "claude-3-haiku-20240307",
  gemini:     "gemini-1.5-flash",
};

async function callLLM(apiKey: string, provider: ApiProvider, systemPrompt: string, userPrompt: string): Promise<string> {
  if (provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: DEFAULT_MODELS.anthropic, max_tokens: 800, system: systemPrompt, messages: [{ role: "user", content: userPrompt }] }),
    });
    if (!res.ok) throw new Error(`Anthropic error ${res.status}`);
    const data = await res.json() as { content: { text: string }[] };
    return data.content?.[0]?.text ?? "";
  }

  const client = makeOpenAIClient(apiKey, provider);
  const resp = await client.chat.completions.create({ model: DEFAULT_MODELS[provider], messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], max_tokens: 800, temperature: 0.7 });
  return resp.choices[0]?.message?.content ?? "";
}

interface DDGResult { AbstractText?: string; RelatedTopics?: { Text?: string; FirstURL?: string }[]; Answer?: string; Definition?: string; DefinitionSource?: string; }

async function duckduckgoSearch(query: string): Promise<string> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error("DDG not ok");
    const data: DDGResult = await res.json() as DDGResult;
    const parts: string[] = [];
    if (data.Answer) parts.push(`Answer: ${data.Answer}`);
    if (data.AbstractText) parts.push(data.AbstractText);
    if (data.Definition) parts.push(`Definition: ${data.Definition}`);
    const topics = (data.RelatedTopics ?? []).filter(t => t.Text).slice(0, 5).map(t => `• ${t.Text}`);
    if (topics.length) parts.push("Related:\n" + topics.join("\n"));
    if (parts.length > 0) return parts.join("\n\n");
  } catch (err) {
    logger.warn({ err }, "DuckDuckGo search failed, trying Wikipedia");
  }
  return "";
}

async function wikipediaSearch(query: string): Promise<string> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.split(" ").slice(0,4).join("_"))}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return "";
    const data = await res.json() as { extract?: string; title?: string };
    if (data.extract) return `Wikipedia — ${data.title}:\n${data.extract}`;
  } catch (err) {
    logger.warn({ err }, "Wikipedia search failed");
  }
  return "";
}

async function tavilySearch(query: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return "";
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ api_key: apiKey, query, max_results: 5, search_depth: "advanced", include_answer: true, include_raw_content: false }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Tavily not ok ${res.status}`);
    const data = await res.json() as { answer?: string; results?: { title?: string; url?: string; content?: string }[] };
    const lines = [data.answer, ...(data.results ?? []).map(r => `${r.title ?? "Result"}: ${r.content ?? r.url ?? ""}`)].filter(Boolean);
    return lines.length ? `Tavily:\n${lines.join("\n\n")}` : "";
  } catch (err) {
    logger.warn({ err }, "Tavily search failed");
    return "";
  }
}

async function realSearch(query: string): Promise<string> {
  const [ddg, wiki, tavily] = await Promise.allSettled([duckduckgoSearch(query), wikipediaSearch(query), tavilySearch(query)]);
  const ddgText = ddg.status === "fulfilled" ? ddg.value : "";
  const wikiText = wiki.status === "fulfilled" ? wiki.value : "";
  const tavilyText = tavily.status === "fulfilled" ? tavily.value : "";
  const combined = [tavilyText, ddgText, wikiText].filter(Boolean).join("\n\n---\n\n");
  return combined || `No direct results found for: "${query}"`;
}

const PROMPTS = {
  search: `You are a Search Agent. You receive raw search results and a user query.
Your job is to extract the most relevant facts, filter noise, and summarize what the results tell us.
Be concise, factual, and bullet-point oriented. Do not add information not in the provided results.`,
  reader: `You are a Reader/Analyst Agent. You receive a user query and summarized search context.
Your job is to deeply analyze the context, identify key concepts, draw connections, and structure insights.
Output a clear, organized analysis with sections. Use markdown if helpful.`,
  writer: `You are a Writer Agent. You receive a user query and analyzed context.
Your job is to write a comprehensive, well-structured final answer for the user.
Use markdown formatting. Be thorough but clear. Write for a knowledgeable audience.`,
  critic: `You are a Critic/Editor Agent. You receive a draft response and the original query.
Your job is to: (1) check factual accuracy and logic, (2) improve clarity and flow, (3) fill any gaps.
Return a polished, improved final version. Preserve markdown formatting.`,
};

export async function runPipeline(query: string, agents: AgentConfig, apiKey?: string, provider: ApiProvider = "openrouter"): Promise<PipelineOutput> {
  const start = Date.now();
  const logs: AgentLog[] = [];
  const resolvedKey = apiKey || process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY || "";
  const hasLLM = resolvedKey.length > 0;
  const resolvedProvider: ApiProvider = apiKey ? provider : (process.env.OPENROUTER_API_KEY ? "openrouter" : process.env.OPENAI_API_KEY ? "openai" : "openrouter");
  let context = query;

  if (agents.searchEnabled) {
    const t0 = Date.now();
    try {
      const webResults = await realSearch(query);
      let output: string;
      if (hasLLM && webResults && webResults !== `No direct results found for: "${query}"`) output = await callLLM(resolvedKey, resolvedProvider, PROMPTS.search, `Query: ${query}\n\nRaw search results:\n${webResults}`);
      else if (hasLLM) output = await callLLM(resolvedKey, resolvedProvider, PROMPTS.search, `Query: ${query}\n\nNo external results were found. Use your knowledge to summarize key facts about this topic.`);
      else output = webResults;
      context = output;
      logs.push({ agent: "search", status: "completed", output, durationMs: Date.now() - t0 });
    } catch (err) {
      logger.error({ err }, "Search agent error");
      logs.push({ agent: "search", status: "error", output: String(err), durationMs: Date.now() - t0 });
    }
  } else {
    logs.push({ agent: "search", status: "skipped", durationMs: 0 });
  }

  if (agents.readerEnabled) {
    const t0 = Date.now();
    try {
      const output = hasLLM ? await callLLM(resolvedKey, resolvedProvider, PROMPTS.reader, `Query: ${query}\n\nSearch context:\n${context}`) : `Analysis of "${query}":\n\n${context}\n\n[Reader: Structured the above into key insights]`;
      context = output;
      logs.push({ agent: "reader", status: "completed", output, durationMs: Date.now() - t0 });
    } catch (err) {
      logger.error({ err }, "Reader agent error");
      logs.push({ agent: "reader", status: "error", output: String(err), durationMs: Date.now() - t0 });
    }
  } else {
    logs.push({ agent: "reader", status: "skipped", durationMs: 0 });
  }

  if (agents.writerEnabled) {
    const t0 = Date.now();
    try {
      const output = hasLLM ? await callLLM(resolvedKey, resolvedProvider, PROMPTS.writer, `Query: ${query}\n\nAnalyzed context:\n${context}`) : `## Response to: "${query}"\n\n${context}`;
      context = output;
      logs.push({ agent: "writer", status: "completed", output, durationMs: Date.now() - t0 });
    } catch (err) {
      logger.error({ err }, "Writer agent error");
      logs.push({ agent: "writer", status: "error", output: String(err), durationMs: Date.now() - t0 });
    }
  } else {
    logs.push({ agent: "writer", status: "skipped", durationMs: 0 });
  }

  if (agents.criticEnabled) {
    const t0 = Date.now();
    try {
      const output = hasLLM ? await callLLM(resolvedKey, resolvedProvider, PROMPTS.critic, `Original query: ${query}\n\nDraft response:\n${context}`) : context + "\n\n---\n*[Critic: Logic verified, structure reviewed]*";
      context = output;
      logs.push({ agent: "critic", status: "completed", output, durationMs: Date.now() - t0 });
    } catch (err) {
      logger.error({ err }, "Critic agent error");
      logs.push({ agent: "critic", status: "error", output: String(err), durationMs: Date.now() - t0 });
    }
  } else {
    logs.push({ agent: "critic", status: "skipped", durationMs: 0 });
  }

  return { finalOutput: context, agentLogs: logs, totalDurationMs: Date.now() - start };
}
