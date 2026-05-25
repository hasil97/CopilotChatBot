import { Router, Request, Response } from 'express';
import crypto from 'crypto';

export const authRouter = Router();

const GITHUB_CLIENT_ID = () => process.env.GITHUB_CLIENT_ID || '';
const GITHUB_CLIENT_SECRET = () => process.env.GITHUB_CLIENT_SECRET || '';
const GITHUB_CALLBACK_URL = () =>
  process.env.GITHUB_CALLBACK_URL || 'http://localhost:3001/api/auth/callback';

// GET /api/auth/login — redirect to GitHub OAuth
authRouter.get('/login', (req: Request, res: Response) => {
  const clientId = GITHUB_CLIENT_ID();
  if (!clientId) {
    res.status(500).json({
      error: 'GitHub Client ID not configured',
      message: 'Set GITHUB_CLIENT_ID in your .env file',
    });
    return;
  }

  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: GITHUB_CALLBACK_URL(),
    scope: 'read:user',
    state,
  });

  res.json({
    url: `https://github.com/login/oauth/authorize?${params.toString()}`,
  });
});

// Extend session for oauthState
declare module 'express-session' {
  interface SessionData {
    oauthState?: string;
  }
}

// GET /api/auth/callback — exchange code for token
authRouter.get('/callback', async (req: Request, res: Response) => {
  const { code, state } = req.query;

  // Validate state
  if (!state || state !== req.session.oauthState) {
    res.redirect('http://localhost:5173?error=invalid_state');
    return;
  }
  delete req.session.oauthState;

  if (!code) {
    res.redirect('http://localhost:5173?error=no_code');
    return;
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID(),
        client_secret: GITHUB_CLIENT_SECRET(),
        code,
        redirect_uri: GITHUB_CALLBACK_URL(),
      }),
    });

    const tokenData = await tokenResponse.json() as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (tokenData.error || !tokenData.access_token) {
      console.error('[Auth] Token exchange failed:', tokenData);
      res.redirect(
        `http://localhost:5173?error=token_exchange_failed&detail=${encodeURIComponent(
          tokenData.error_description || tokenData.error || 'Unknown error'
        )}`
      );
      return;
    }

    // Fetch user profile
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
      },
    });

    const userData = await userResponse.json() as {
      login: string;
      name: string | null;
      avatar_url: string;
    };

    // Store in session
    req.session.accessToken = tokenData.access_token;
    req.session.tokenSource = 'oauth';
    req.session.user = {
      login: userData.login,
      name: userData.name,
      avatar_url: userData.avatar_url,
    };

    console.log(`[Auth] User ${userData.login} authenticated via OAuth`);
    res.redirect('http://localhost:5173?auth=success');
  } catch (err) {
    console.error('[Auth] Callback error:', err);
    res.redirect(
      `http://localhost:5173?error=callback_failed&detail=${encodeURIComponent(
        String(err)
      )}`
    );
  }
});

// GET /api/auth/status — check auth state
authRouter.get('/status', (req: Request, res: Response) => {
  const hasToken = !!req.session.accessToken;
  const hasPat = !!process.env.GITHUB_PAT;
  const hasAnthropicKey = !!req.session.anthropicApiKey || !!process.env.ANTHROPIC_API_KEY;

  res.json({
    authenticated: hasToken || hasPat || hasAnthropicKey,
    tokenSource: req.session.tokenSource || (hasPat ? 'pat' : null),
    user: req.session.user || null,
    hasOAuthConfig: !!GITHUB_CLIENT_ID(),
    hasPATFallback: hasPat,
    hasAnthropicKey,
  });
});

// POST /api/auth/pat-login — login with a GitHub PAT
authRouter.post('/pat-login', async (req: Request, res: Response) => {
  const { token } = req.body as { token?: string };
  if (!token) {
    res.status(400).json({ error: 'Missing token', message: 'Please provide a GitHub PAT' });
    return;
  }

  try {
    // Validate the PAT by fetching user info
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    });

    if (!userResponse.ok) {
      res.status(401).json({ error: 'invalid_token', message: 'Invalid GitHub PAT — could not authenticate' });
      return;
    }

    const userData = await userResponse.json() as {
      login: string;
      name: string | null;
      avatar_url: string;
    };

    req.session.accessToken = token;
    req.session.tokenSource = 'pat';
    req.session.user = {
      login: userData.login,
      name: userData.name,
      avatar_url: userData.avatar_url,
    };

    console.log(`[Auth] User ${userData.login} authenticated via PAT`);
    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error('[Auth] PAT login error:', err);
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// POST /api/auth/anthropic-login — store Anthropic API key in session
authRouter.post('/anthropic-login', async (req: Request, res: Response) => {
  const { apiKey } = req.body as { apiKey?: string };
  if (!apiKey) {
    res.status(400).json({ error: 'Missing apiKey', message: 'Please provide an Anthropic API key' });
    return;
  }

  try {
    // Validate the key with a minimal request
    const validateRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    });

    if (!validateRes.ok) {
      const errBody = await validateRes.text();
      if (validateRes.status === 401) {
        res.status(401).json({ error: 'invalid_key', message: 'Invalid Anthropic API key' });
        return;
      }
      // 400/429 etc. means the key is valid but request was rejected for other reasons — that's fine
      if (validateRes.status >= 500) {
        res.status(502).json({ error: 'anthropic_error', message: `Anthropic API error: ${errBody}` });
        return;
      }
    }

    req.session.anthropicApiKey = apiKey;
    req.session.tokenSource = 'anthropic';
    req.session.accessToken = 'anthropic-session'; // marker so requireAuth passes
    req.session.user = {
      login: 'anthropic-user',
      name: 'Anthropic User',
      avatar_url: '',
    };

    console.log('[Auth] User authenticated via Anthropic API key');
    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error('[Auth] Anthropic login error:', err);
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// POST /api/auth/skip — skip login and use server-configured tokens
authRouter.post('/skip', (req: Request, res: Response) => {
  const hasPat = !!process.env.GITHUB_PAT;
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;

  if (!hasPat && !hasAnthropicKey) {
    res.status(400).json({
      error: 'no_tokens',
      message: 'No server-configured tokens available. Set GITHUB_PAT or ANTHROPIC_API_KEY in .env',
    });
    return;
  }

  req.session.tokenSource = 'skip';
  if (hasPat) {
    req.session.accessToken = process.env.GITHUB_PAT;
  }
  if (hasAnthropicKey) {
    req.session.anthropicApiKey = process.env.ANTHROPIC_API_KEY;
  }
  req.session.user = {
    login: 'local-user',
    name: 'Local User',
    avatar_url: '',
  };

  console.log('[Auth] User skipped login — using server tokens');
  res.json({ success: true, user: req.session.user });
});

// POST /api/auth/logout — destroy session
authRouter.post('/logout', (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ error: 'Failed to logout' });
      return;
    }
    res.json({ success: true });
  });
});
