import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { extractPRNumber, fetchPRContext, formatPRContextForModel } from '../services/prContext.js';

export const chatRouter = Router();

const GITHUB_MODELS_ENDPOINT = 'https://models.inference.ai.azure.com/chat/completions';
const ANTHROPIC_ENDPOINT = 'https://api.anthropic.com/v1/messages';

// Models that should route to Anthropic's direct API
const ANTHROPIC_DIRECT_MODELS = [
  'claude-sonnet-4-20250514',
  'claude-opus-4-20250514',
  'claude-3-7-sonnet-20250219',
  'claude-3-5-sonnet-20241022',
  'claude-3-5-haiku-20241022',
];

function isAnthropicDirectModel(model: string): boolean {
  // Match known models or any model ID that looks like an Anthropic model
  return ANTHROPIC_DIRECT_MODELS.includes(model) || model.startsWith('claude-');
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
}

chatRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  const { model, messages } = req.body as ChatRequest;

  if (!model) {
    res.status(400).json({ error: 'Missing model', message: 'Please select a model' });
    return;
  }
  if (!messages || messages.length === 0) {
    res.status(400).json({ error: 'Missing messages', message: 'Please provide messages' });
    return;
  }

  // Prefer PAT for Models API (enterprise OAuth tokens may not have Models access)
  const token = process.env.GITHUB_PAT || req.session.accessToken;
  if (!token) {
    res.status(401).json({
      error: 'No token available',
      message: 'Neither OAuth token nor GITHUB_PAT is configured',
    });
    return;
  }

  const tokenSource = process.env.GITHUB_PAT ? 'pat' : (req.session.tokenSource || 'pat');

  // Add system prompt if not present
  let fullMessages: ChatMessage[] = messages[0]?.role === 'system'
    ? messages
    : [
        {
          role: 'system',
          content: 'You are a helpful AI assistant similar to GitHub Copilot Chat. Provide clear, concise, and accurate answers. When showing code, use markdown code blocks with language identifiers.',
        },
        ...messages,
      ];

  // Check if the user is asking about a PR — enrich with ADO context
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  if (lastUserMessage) {
    const prNumber = extractPRNumber(lastUserMessage.content);
    if (prNumber) {
      console.log(`[Chat] Detected PR reference: #${prNumber}, fetching context from Azure DevOps...`);
      try {
        const prContext = await fetchPRContext(prNumber);
        if (prContext) {
          console.log(`[Chat] PR #${prNumber} context loaded: "${prContext.title}" (${prContext.files.length} files)`);
          const prSystemPrompt = formatPRContextForModel(prContext, lastUserMessage.content);
          // Replace system message with PR-enriched one
          fullMessages = [
            { role: 'system', content: prSystemPrompt },
            ...fullMessages.filter((m) => m.role !== 'system'),
          ];
        } else {
          console.log(`[Chat] PR #${prNumber} not found in Azure DevOps`);
        }
      } catch (err) {
        console.error(`[Chat] Error fetching PR context:`, err);
        // Continue without PR context
      }
    }
  }

  try {
    console.log(`[Chat] Request: model=${model}, messages=${fullMessages.length}, tokenSource=${tokenSource}`);

    // Route to Anthropic direct API or GitHub Models
    if (isAnthropicDirectModel(model)) {
      const anthropicKey = req.session.anthropicApiKey || process.env.ANTHROPIC_API_KEY;
      if (!anthropicKey) {
        res.status(401).json({
          error: 'no_anthropic_key',
          message: 'Anthropic API key not configured. Please log in with an Anthropic key or set ANTHROPIC_API_KEY in .env',
          model,
        });
        return;
      }

      await handleAnthropicRequest(res, model, fullMessages, anthropicKey, tokenSource);
    } else {
      await handleGitHubModelsRequest(res, model, fullMessages, token, tokenSource);
    }
  } catch (err) {
    console.error('[Chat] Request error:', err);

    const isNetworkError = err instanceof TypeError && String(err).includes('fetch');
    res.status(isNetworkError ? 503 : 500).json({
      error: isNetworkError ? 'network_error' : 'server_error',
      message: String(err),
      tokenSource,
      model,
    });
  }
});

async function handleGitHubModelsRequest(
  res: Response,
  model: string,
  messages: ChatMessage[],
  token: string,
  tokenSource: string
) {
    const apiResponse = await fetch(GITHUB_MODELS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!apiResponse.ok) {
      const errorBody = await apiResponse.text();
      let parsedError: { error?: { message?: string; code?: string } } = {};
      try {
        parsedError = JSON.parse(errorBody);
      } catch {
        // not JSON
      }

      console.error(`[Chat] API error ${apiResponse.status}:`, errorBody);

      const statusMap: Record<number, string> = {
        401: 'invalid_token',
        403: 'subscription_missing',
        404: 'model_unavailable',
        429: 'rate_limit',
      };

      res.status(apiResponse.status).json({
        error: statusMap[apiResponse.status] || 'api_error',
        message: parsedError.error?.message || `GitHub Models API returned ${apiResponse.status}`,
        code: parsedError.error?.code || null,
        detail: errorBody,
        tokenSource,
        model,
      });
      return;
    }

    // Stream the response via SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Token-Source', tokenSource);

    const reader = apiResponse.body?.getReader();
    if (!reader) {
      res.write(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`);
      res.end();
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') {
            res.write('data: [DONE]\n\n');
            continue;
          }

          try {
            const parsed = JSON.parse(data) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
          } catch {
            // skip unparseable chunks
          }
        }
      }
    } catch (streamErr) {
      console.error('[Chat] Stream error:', streamErr);
      res.write(`data: ${JSON.stringify({ error: 'stream_error', message: String(streamErr) })}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
}

async function handleAnthropicRequest(
  res: Response,
  model: string,
  messages: ChatMessage[],
  apiKey: string,
  tokenSource: string
) {
  // Anthropic uses a different message format — extract system prompt separately
  const systemMessages = messages.filter((m) => m.role === 'system');
  const nonSystemMessages = messages.filter((m) => m.role !== 'system');
  const systemPrompt = systemMessages.map((m) => m.content).join('\n\n') || undefined;

  const anthropicMessages = nonSystemMessages.map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const apiResponse = await fetch(ANTHROPIC_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: anthropicMessages,
      stream: true,
    }),
  });

  if (!apiResponse.ok) {
    const errorBody = await apiResponse.text();
    console.error(`[Chat] Anthropic API error ${apiResponse.status}:`, errorBody);

    let parsedError: { error?: { message?: string; type?: string } } = {};
    try {
      parsedError = JSON.parse(errorBody);
    } catch { /* not JSON */ }

    res.status(apiResponse.status).json({
      error: parsedError.error?.type || 'anthropic_error',
      message: parsedError.error?.message || `Anthropic API returned ${apiResponse.status}`,
      detail: errorBody,
      tokenSource,
      model,
    });
    return;
  }

  // Stream SSE from Anthropic
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Token-Source', tokenSource);

  const reader = apiResponse.body?.getReader();
  if (!reader) {
    res.write(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`);
    res.end();
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const data = trimmed.slice(6);
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data) as {
            type?: string;
            delta?: { type?: string; text?: string };
          };

          // Anthropic streaming events: content_block_delta has the text
          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            res.write(`data: ${JSON.stringify({ content: parsed.delta.text })}\n\n`);
          }
          if (parsed.type === 'message_stop') {
            // done
          }
        } catch {
          // skip unparseable
        }
      }
    }
  } catch (streamErr) {
    console.error('[Chat] Anthropic stream error:', streamErr);
    res.write(`data: ${JSON.stringify({ error: 'stream_error', message: String(streamErr) })}\n\n`);
  }

  res.write('data: [DONE]\n\n');
  res.end();
}

// Mock endpoint for testing without real API
chatRouter.post('/mock', (req: Request, res: Response) => {
  const { model, messages } = req.body as ChatRequest;
  const lastMessage = messages?.[messages.length - 1]?.content || '';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Token-Source', 'mock');

  const mockResponse = `This is a **mock response** from model \`${model}\`.\n\nYou said: "${lastMessage}"\n\n\`\`\`typescript\nconsole.log("Hello from mock mode!");\n\`\`\`\n\nMock mode is active because the real GitHub Models API is not being used. Configure your token to use real models.`;

  const words = mockResponse.split(' ');
  let index = 0;

  const interval = setInterval(() => {
    if (index >= words.length) {
      clearInterval(interval);
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }
    const word = (index === 0 ? '' : ' ') + words[index];
    res.write(`data: ${JSON.stringify({ content: word })}\n\n`);
    index++;
  }, 50);
});
