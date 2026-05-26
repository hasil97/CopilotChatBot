// Bypass corporate proxy TLS interception for local dev
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import express from 'express';
import cors from 'cors';
import session from 'express-session';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth.js';
import { chatRouter } from './routes/chat.js';
import { devopsRouter } from './routes/devops.js';
import { modelsRouter } from './routes/models.js';

dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'copilot-chat-bot-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // false for local dev (HTTP)
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'lax',
  },
}));

// Extend session type
declare module 'express-session' {
  interface SessionData {
    accessToken?: string;
    tokenSource?: 'oauth' | 'pat' | 'anthropic' | 'skip';
    anthropicApiKey?: string;
    user?: {
      login: string;
      name: string | null;
      avatar_url: string;
    };
  }
}

// Routes
app.use('/api/auth', authRouter);
app.use('/api/chat', chatRouter);
app.use('/api/devops', devopsRouter);
app.use('/api/models', modelsRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] GitHub Client ID configured: ${!!process.env.GITHUB_CLIENT_ID}`);
  console.log(`[Server] GitHub PAT fallback configured: ${!!process.env.GITHUB_PAT}`);
  console.log(`[Server] Anthropic API key configured: ${!!process.env.ANTHROPIC_API_KEY}`);
  console.log(`[Server] Azure DevOps configured: ${!!(process.env.ADO_PAT && process.env.ADO_ORG && process.env.ADO_PROJECT)}`);
});
