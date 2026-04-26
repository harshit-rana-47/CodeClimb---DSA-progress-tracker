import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createId, readStore, updateStore } from './storage.js';
import { hashPassword, publicUser, signToken, verifyPassword, verifyToken } from './auth.js';
import { dashboardFor } from './analytics.js';
import { problemById, problems, topics } from './problemBank.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT ?? 4170);
const jwtSecret = process.env.JWT_SECRET ?? 'local-development-secret-change-me';
const validStatuses = new Set(['todo', 'learning', 'revise', 'solved']);

app.use(express.json({ limit: '1mb' }));

function cleanEmail(email = '') {
  return String(email).trim().toLowerCase();
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token ? verifyToken(token, jwtSecret) : null;
  if (!payload?.sub) return res.status(401).json({ message: 'Authentication required' });
  req.userId = payload.sub;
  next();
}

function makeToken(user) {
  return signToken({ sub: user.id, email: user.email, name: user.name }, jwtSecret);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, problems: problems.length, topics: topics.length });
});

app.post('/api/auth/register', async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const email = cleanEmail(req.body.email);
  const password = String(req.body.password ?? '');

  if (name.length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters' });
  if (!email.includes('@')) return res.status(400).json({ message: 'Enter a valid email address' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });

  const result = await updateStore((store) => {
    if (store.users.some((user) => user.email === email)) {
      return { error: 'An account with this email already exists' };
    }

    const { salt, hash } = hashPassword(password);
    const user = {
      id: createId('user'),
      name,
      email,
      passwordHash: hash,
      passwordSalt: salt,
      joinedAt: new Date().toISOString()
    };

    store.users.push(user);
    store.progress[user.id] = {};
    store.preferences[user.id] = { dailyGoal: 6, focusTopics: ['arrays', 'strings', 'graphs'] };
    return { user };
  });

  if (result.error) return res.status(409).json({ message: result.error });
  res.status(201).json({ user: publicUser(result.user), token: makeToken(result.user) });
});

app.post('/api/auth/login', async (req, res) => {
  const email = cleanEmail(req.body.email);
  const password = String(req.body.password ?? '');
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.email === email);

  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ user: publicUser(user), token: makeToken(user) });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(user) });
});

app.get('/api/dashboard', requireAuth, async (req, res) => {
  const store = await readStore();
  res.json(dashboardFor(store, req.userId));
});

app.get('/api/problems', requireAuth, async (req, res) => {
  const store = await readStore();
  const dashboard = dashboardFor(store, req.userId);
  res.json({ problems: dashboard.problems, topics: dashboard.topics });
});

app.patch('/api/progress/:problemId', requireAuth, async (req, res) => {
  const problem = problemById.get(req.params.problemId);
  if (!problem) return res.status(404).json({ message: 'Problem not found' });

  const result = await updateStore((store) => {
    store.progress[req.userId] ??= {};
    const existing = store.progress[req.userId][problem.id] ?? {
      problemId: problem.id,
      status: 'todo',
      confidence: 0,
      notes: '',
      favorite: false,
      attempts: 0,
      minutes: 0,
      firstSeenAt: new Date().toISOString(),
      updatedAt: null,
      solvedAt: null
    };

    const next = { ...existing };
    const now = new Date().toISOString();
    let meaningfulActivity = false;

    if (req.body.status !== undefined) {
      if (!validStatuses.has(req.body.status)) return { error: 'Invalid status' };
      if (next.status !== req.body.status) meaningfulActivity = true;
      next.status = req.body.status;
      next.solvedAt = req.body.status === 'solved' ? next.solvedAt ?? now : null;
    }

    if (req.body.confidence !== undefined) {
      const confidence = Number(req.body.confidence);
      if (!Number.isInteger(confidence) || confidence < 0 || confidence > 5) {
        return { error: 'Confidence must be between 0 and 5' };
      }
      next.confidence = confidence;
    }

    if (req.body.notes !== undefined) next.notes = String(req.body.notes).slice(0, 1200);
    if (req.body.favorite !== undefined) next.favorite = Boolean(req.body.favorite);
    if (req.body.incrementAttempt) {
      next.attempts = (next.attempts ?? 0) + 1;
      meaningfulActivity = true;
    }
    if (req.body.minutes !== undefined) {
      const minutes = Number(req.body.minutes);
      if (!Number.isFinite(minutes) || minutes < 0 || minutes > 600) {
        return { error: 'Minutes must be between 0 and 600' };
      }
      next.minutes = Math.round((next.minutes ?? 0) + minutes);
      meaningfulActivity = meaningfulActivity || minutes > 0;
    }

    next.updatedAt = now;
    store.progress[req.userId][problem.id] = next;

    if (meaningfulActivity) {
      store.activity.push({
        id: createId('activity'),
        userId: req.userId,
        problemId: problem.id,
        status: next.status,
        minutes: Number(req.body.minutes ?? 0),
        at: now
      });
    }

    return { progress: next };
  });

  if (result.error) return res.status(400).json({ message: result.error });
  const store = await readStore();
  res.json({ progress: result.progress, dashboard: dashboardFor(store, req.userId) });
});

app.patch('/api/preferences', requireAuth, async (req, res) => {
  const result = await updateStore((store) => {
    const current = { dailyGoal: 6, focusTopics: [], ...(store.preferences[req.userId] ?? {}) };
    const next = { ...current };

    if (req.body.dailyGoal !== undefined) {
      const dailyGoal = Number(req.body.dailyGoal);
      if (!Number.isInteger(dailyGoal) || dailyGoal < 1 || dailyGoal > 20) {
        return { error: 'Daily goal must be between 1 and 20' };
      }
      next.dailyGoal = dailyGoal;
    }

    if (req.body.focusTopics !== undefined) {
      const validTopicIds = new Set(topics.map((topic) => topic.id));
      const focusTopics = Array.isArray(req.body.focusTopics) ? req.body.focusTopics : [];
      next.focusTopics = focusTopics.filter((topicId) => validTopicIds.has(topicId)).slice(0, 5);
    }

    store.preferences[req.userId] = next;
    return { preferences: next };
  });

  if (result.error) return res.status(400).json({ message: result.error });
  const store = await readStore();
  res.json({ preferences: result.preferences, dashboard: dashboardFor(store, req.userId) });
});

app.get('/api/export', requireAuth, async (req, res) => {
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.id === req.userId);
  res.json({
    exportedAt: new Date().toISOString(),
    user: publicUser(user),
    preferences: store.preferences[req.userId] ?? {},
    progress: Object.values(store.progress[req.userId] ?? {}),
    activity: (store.activity ?? []).filter((event) => event.userId === req.userId)
  });
});

app.post('/api/import', requireAuth, async (req, res) => {
  const incoming = Array.isArray(req.body.progress) ? req.body.progress : [];

  const result = await updateStore((store) => {
    store.progress[req.userId] ??= {};
    let imported = 0;

    for (const record of incoming) {
      if (!problemById.has(record.problemId)) continue;
      const status = validStatuses.has(record.status) ? record.status : 'todo';
      store.progress[req.userId][record.problemId] = {
        problemId: record.problemId,
        status,
        confidence: Math.min(5, Math.max(0, Number(record.confidence ?? 0))),
        notes: String(record.notes ?? '').slice(0, 1200),
        favorite: Boolean(record.favorite),
        attempts: Math.max(0, Number(record.attempts ?? 0)),
        minutes: Math.max(0, Number(record.minutes ?? 0)),
        firstSeenAt: record.firstSeenAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        solvedAt: status === 'solved' ? record.solvedAt ?? new Date().toISOString() : null
      };
      imported += 1;
    }

    return { imported };
  });

  const store = await readStore();
  res.json({ imported: result.imported, dashboard: dashboardFor(store, req.userId) });
});

const clientDist = path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (_req, res, next) => {
  res.sendFile(path.join(clientDist, 'index.html'), (error) => {
    if (error) next();
  });
});

app.listen(port, '127.0.0.1', () => {
  console.log(`DSA Progress Tracker API running at http://127.0.0.1:${port}`);
});
