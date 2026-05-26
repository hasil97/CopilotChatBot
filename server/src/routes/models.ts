import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

export const modelsRouter = Router();

const ANTHROPIC_MODELS_ENDPOINT = 'https://api.anthropic.com/v1/models';

interface AnthropicModel {
  id: string;
  display_name: string;
  type: string;
}

interface AnthropicModelsResponse {
  data: AnthropicModel[];
  has_more: boolean;
  first_id: string | null;
  last_id: string | null;
}

// GET /api/models/anthropic — fetch available models from Anthropic API
modelsRouter.get('/anthropic', requireAuth, async (req: Request, res: Response) => {
  const apiKey = req.session.anthropicApiKey || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(401).json({
      error: 'no_anthropic_key',
      message: 'No Anthropic API key available',
    });
    return;
  }

  try {
    const apiResponse = await fetch(`${ANTHROPIC_MODELS_ENDPOINT}?limit=100`, {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
    });

    if (!apiResponse.ok) {
      const errorBody = await apiResponse.text();
      console.error(`[Models] Anthropic API error ${apiResponse.status}:`, errorBody);
      res.status(apiResponse.status).json({
        error: 'anthropic_error',
        message: `Failed to fetch models: ${apiResponse.status}`,
      });
      return;
    }

    const data = (await apiResponse.json()) as AnthropicModelsResponse;

    // Filter to chat-capable models and format for the client
    const models = data.data
      .filter((m) => m.type === 'model')
      .map((m) => ({
        id: m.id,
        displayName: m.display_name || m.id,
        provider: 'Anthropic',
        description: `${m.display_name || m.id} via Anthropic API`,
        backend: 'anthropic' as const,
      }));

    console.log(`[Models] Fetched ${models.length} Anthropic models`);
    res.json({ models });
  } catch (err) {
    console.error('[Models] Error fetching Anthropic models:', err);
    res.status(500).json({
      error: 'server_error',
      message: String(err),
    });
  }
});
