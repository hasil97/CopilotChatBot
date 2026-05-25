import { Request, Response, NextFunction } from 'express';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  // Check session token first, then fall back to PAT or Anthropic key
  if (req.session.accessToken) {
    next();
    return;
  }

  if (req.session.anthropicApiKey) {
    // Anthropic-only session — allow through
    next();
    return;
  }

  if (process.env.GITHUB_PAT) {
    // Auto-populate session with PAT fallback
    req.session.accessToken = process.env.GITHUB_PAT;
    req.session.tokenSource = 'pat';
    next();
    return;
  }

  if (process.env.ANTHROPIC_API_KEY) {
    // Auto-populate with Anthropic fallback
    req.session.anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    req.session.tokenSource = 'anthropic';
    next();
    return;
  }

  res.status(401).json({
    error: 'Not authenticated',
    message: 'Please log in with GitHub, provide a PAT, or an Anthropic API key',
  });
}
