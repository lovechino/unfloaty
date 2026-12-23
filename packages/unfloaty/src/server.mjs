// MCP server của unfloaty (M6), theo docs/mcp-design.md. Chỉ tra cứu dữ liệu pack đóng kèm:
// không gọi LLM, không gọi mạng, không cần key. Dùng SDK chính thức v2 (@modelcontextprotocol/server),
// phục vụ cả client 2025 (initialize) lẫn 2026-07-28 (server/discover, _meta) từ cùng một factory.
import { McpServer, ResourceTemplate, inputRequired, inputResponse, acceptedContent, SUPPORTED_PROTOCOL_VERSIONS, CLIENT_CAPABILITIES_META_KEY } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { entries, findTerm, nearestIds } from './pack.mjs';
import { suggest, resolveChoice } from './suggest.mjs';

export const SERVER_NAME = 'unfloaty';
export const MODERN_PROTOCOL = '2026-07-28';
const READ_ONLY = { readOnlyHint: true, idempotentHint: true, openWorldHint: false, destructiveHint: false };

const Candidate = z.object({
  id: z.string(), term: z.string(), domain: z.string(), category: z.string().nullable(),
  score: z.number().nullable(), matched_phrase: z.string().nullable(), definition: z.string(), clarify_only: z.boolean(),
});
const SuggestOut = z.object({
  status: z.enum(['matched', 'needs_clarification', 'no_match']),
  candidates: z.array(Candidate),
  question: z.string().optional(),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
});

/** Client có khai báo elicitation không: 2026-07-28 đọc từ _meta của request, 2025 từ lúc initialize. */
export function clientCanElicit(server, ctx) {
  const env = ctx?.mcpReq?.envelope ?? {};
  const caps = env[CLIENT_CAPABILITIES_META_KEY] ?? server.server.getClientCapabilities?.() ?? {};
  return Boolean(caps?.elicitation);
}

const result = obj => ({ content: [{ type: 'text', text: JSON.stringify(obj) }], structuredContent: obj });

/** Thứ tự đăng ký = thứ tự tools/list, cố định suốt phiên (docs/mcp-design.md §2). */
export const TOOL_SUMMARIES = [
  ['suggest_terms', 'Turn a vague description of how the game should feel into candidate game-feel terms, or a clarifying question.'],
  ['lookup_term', 'Full entry for one term (by id, name or alias): definition, how to implement, pitfalls, typical parameters, reference games.'],
  ['list_terms', 'List the available terms, optionally filtered by domain or category.'],
  ['about', 'Pack and glossary versions, and the MCP protocol versions this server speaks.'],
  ['list_available_actions', 'List every tool of this server with one line each (fallback for clients that show tools poorly).'],
];

export function createServer(pack) {
  const server = new McpServer({ name: SERVER_NAME, version: pack.packVersion });
  const domainEnum = z.enum(pack.domains.map(d => d.domain));
  const desc = Object.fromEntries(TOOL_SUMMARIES);

  server.registerTool('suggest_terms', {
    title: 'Suggest game-feel terms',
    description: `${desc.suggest_terms} Use it before changing a game when the user's wording is vague ("floaty", "hits feel weak", Vietnamese welcome). With ask_user: true and a client that supports elicitation, the server asks the user directly when the request is ambiguous; otherwise it returns status "needs_clarification" with a question and options for you to ask.`,
    inputSchema: z.object({
      text: z.string().min(1).max(2000).describe("The user's own words"),
      domain: domainEnum.optional(),
      top: z.number().int().min(1).max(10).optional(),
      ask_user: z.boolean().optional().describe('Ask the user through the client when ambiguous (needs elicitation support)'),
    }),
    outputSchema: SuggestOut,
    annotations: READ_ONLY,
  }, async ({ text, domain, top = 3, ask_user = false }, ctx) => {
    const prior = suggest(pack, { text, domain, top });
    if (prior.status !== 'needs_clarification' || !ask_user || !clientCanElicit(server, ctx)) return result(prior);
    const values = prior.options.map(o => o.value);
    const answer = acceptedContent(ctx.mcpReq.inputResponses, 'choice', z.object({ choice: z.enum(values) }));
    if (answer) return result(resolveChoice(pack, prior, answer.choice));
    const view = inputResponse(ctx.mcpReq.inputResponses, 'choice');
    if (view.kind === 'elicit') return result(prior); // người dùng từ chối/huỷ: trả câu hỏi để agent tự xử lý
    return inputRequired({
      inputRequests: {
        choice: inputRequired.elicit({
          message: prior.question,
          requestedSchema: {
            type: 'object',
            properties: { choice: { type: 'string', title: 'Choice', oneOf: prior.options.map(o => ({ const: o.value, title: o.label })) } },
            required: ['choice'],
          },
        }),
      },
    });
  });

  server.registerTool('lookup_term', {
    title: 'Look up a term',
    description: desc.lookup_term,
    inputSchema: z.object({ id: z.string().max(200).optional(), term: z.string().max(200).optional(), domain: domainEnum.optional() }),
    annotations: READ_ONLY,
  }, async ({ id, term, domain }) => {
    if (!id && !term) return { content: [{ type: 'text', text: 'Give "id" or "term".' }], isError: true };
    const hit = findTerm(pack, { id, term, domain });
    if (!hit) {
      const near = nearestIds(pack, id ?? term);
      return { content: [{ type: 'text', text: `No term "${id ?? term}". Closest ids: ${near.join(', ')}` }], isError: true };
    }
    return result({ domain: hit.d.domain, glossary_version: hit.d.glossary.glossary_version, ...hit.t });
  });

  server.registerTool('list_terms', {
    title: 'List terms',
    description: desc.list_terms,
    inputSchema: z.object({ domain: domainEnum.optional(), category: z.string().max(100).optional() }),
    outputSchema: z.object({ terms: z.array(z.object({ id: z.string(), term: z.string(), domain: z.string(), category: z.string().nullable(), clarify_only: z.boolean() })) }),
    annotations: READ_ONLY,
  }, async ({ domain, category }) => {
    const terms = pack.domains.filter(d => !domain || d.domain === domain)
      .flatMap(d => entries(d).map(t => ({ id: t.id, term: t.term, domain: d.domain, category: t.category ?? null, clarify_only: t.clarify_only })))
      .filter(t => !category || t.category === category);
    return result({ terms });
  });

  server.registerTool('about', {
    title: 'About this pack',
    description: desc.about,
    outputSchema: z.object({
      server: z.string(), pack_version: z.string(),
      domains: z.array(z.object({ domain: z.string(), skill: z.string(), glossary_version: z.string(), terms: z.number() })),
      protocol_versions: z.array(z.string()),
    }),
    annotations: READ_ONLY,
  }, async () => result({
    server: SERVER_NAME, pack_version: pack.packVersion,
    domains: pack.domains.map(d => ({ domain: d.domain, skill: d.skill, glossary_version: d.glossary.glossary_version, terms: d.glossary.terms.length })),
    protocol_versions: [MODERN_PROTOCOL, ...SUPPORTED_PROTOCOL_VERSIONS],
  }));

  server.registerTool('list_available_actions', {
    title: 'List available actions',
    description: desc.list_available_actions,
    outputSchema: z.object({ actions: z.array(z.object({ name: z.string(), summary: z.string() })) }),
    annotations: READ_ONLY,
  }, async () => result({ actions: TOOL_SUMMARIES.map(([name, summary]) => ({ name, summary })) }));

  // Phần thêm (docs/mcp-design.md §5): resources và một prompt. Client không hỗ trợ vẫn dùng đủ qua tools.
  for (const d of pack.domains) {
    server.registerResource(`glossary-${d.domain}`, `glossary://${d.domain}`, {
      title: `${d.skill} glossary (${d.domain})`, description: `Whole glossary.json of the ${d.domain} domain (CC BY-SA 4.0)`, mimeType: 'application/json',
    }, async uri => ({ contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(d.glossary) }] }));
  }
  server.registerResource('term', new ResourceTemplate('term://{domain}/{id}', {
    list: async () => ({ resources: pack.domains.flatMap(d => entries(d).map(t => ({ uri: `term://${d.domain}/${t.id}`, name: t.term }))) }),
  }), { title: 'One glossary term', description: 'One entry of a domain glossary', mimeType: 'application/json' }, async (uri, { domain, id }) => {
    const hit = findTerm(pack, { id: String(id), domain: String(domain) });
    if (!hit) throw new Error(`No term ${domain}/${id}`);
    return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(hit.t) }] };
  });

  server.registerPrompt('clarify-feel-request', {
    title: 'Clarify a game-feel request',
    description: 'Steps for turning a vague game-feel request into a precise term before writing code.',
    argsSchema: z.object({ request: z.string().max(2000).describe("The user's own words") }),
  }, ({ request }) => ({
    messages: [{
      role: 'user',
      content: { type: 'text', text: `${pack.domains.map(d => d.clarifyMd.trim()).filter(Boolean).join('\n\n')}\n\nThe user's request:\n${request}\n\nCall suggest_terms with the request. If it returns needs_clarification, ask the user its question with its options, in plain words, keeping the user's wording.` },
    }],
  }));

  return server;
}
