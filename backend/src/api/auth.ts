import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { RecentSession } from '../models/RecentSession.js';

export const authRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';

// Helper to generate token
function generateToken(username: string) {
  return jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });
}

// Middleware to authenticate
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || !decoded) return res.status(403).json({ error: 'Invalid token' });
    (req as any).user = decoded; // { username }
    next();
  });
}

authRouter.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

  const cleanUsername = username.toLowerCase().trim();
  if (cleanUsername.length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters' });
  if (!/^[a-z0-9_]+$/.test(cleanUsername)) return res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores' });

  try {
    const existing = await User.findOne({ username: cleanUsername });
    if (existing) return res.status(409).json({ error: 'Username already taken' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = new User({ username: cleanUsername, passwordHash });
    await user.save();

    const token = generateToken(cleanUsername);
    res.json({ token, username: cleanUsername });
  } catch (err: any) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Username already taken or invalid' });
    }
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

  const cleanUsername = username.toLowerCase().trim();

  try {
    const user = await User.findOne({ username: cleanUsername });
    if (!user) return res.status(401).json({ error: 'Invalid username or password' });

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid username or password' });

    const token = generateToken(cleanUsername);
    res.json({ token, username: cleanUsername });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

authRouter.get('/me', authenticateToken, (req, res) => {
  res.json({ username: (req as any).user.username });
});

authRouter.get('/recent', authenticateToken, async (req, res) => {
  try {
    const username = (req as any).user.username;
    // Get sessions where user joined someone else's room, sorted by most recent
    const sessions = await RecentSession.find({ userId: username })
      .sort({ lastJoinedAt: -1 })
      .limit(10);
    res.json({ sessions });
  } catch (err) {
    console.error('Recent sessions error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});
