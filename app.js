const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));
app.set('view engine', 'ejs');

// ─── Config ───────────────────────────────────────────────────────────────────
const ACCESS_SECRET  = process.env.ACCESS_SECRET  || 'jwt_access_super_secret_key_2024';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'jwt_refresh_super_secret_key_2024';
const ACCESS_EXPIRY  = '15m';
const REFRESH_EXPIRY = '7d';

// In-memory store (demo purposes — use a real DB in production)
let users = [];
let refreshTokenStore = []; // stores valid refresh tokens

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRY });
}

function generateRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRY });
}

function decodeTokenSafe(token, secret) {
  try {
    return jwt.verify(token, secret);
  } catch (err) {
    return null;
  }
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.cookies.access_token;
  if (!token) return res.redirect('/login?msg=Please login to continue');

  const decoded = decodeTokenSafe(token, ACCESS_SECRET);
  if (!decoded) return res.redirect('/login?msg=Session expired. Please login again');

  req.user = decoded;
  next();
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Landing page
app.get('/', (req, res) => {
  const token = req.cookies.access_token;
  const isLoggedIn = token && decodeTokenSafe(token, ACCESS_SECRET);
  res.render('landing', { isLoggedIn });
});

// Signup
app.get('/signup', (req, res) => {
  res.render('signup', { msg: req.query.msg || '' });
});

app.post('/signup', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.render('signup', { msg: 'All fields are required' });
  }

  const exists = users.find(u => u.username === username || u.email === email);
  if (exists) {
    return res.render('signup', { msg: 'Username or email already taken' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  users.push({ username, email, password: hashedPassword, createdAt: new Date() });

  res.redirect('/login?msg=Account created! Please login.');
});

// Login
app.get('/login', (req, res) => {
  res.render('login', { msg: req.query.msg || '' });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  const user = users.find(u => u.username === username);
  if (!user) {
    return res.render('login', { msg: 'Invalid username or password' });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.render('login', { msg: 'Invalid username or password' });
  }

  const payload = { username: user.username, email: user.email };
  const accessToken  = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // Store refresh token
  refreshTokenStore.push(refreshToken);

  // Set cookies
  res.cookie('access_token', accessToken, {
    httpOnly: true,
    maxAge: 15 * 60 * 1000, // 15 minutes
    sameSite: 'strict'
  });
  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    sameSite: 'strict'
  });

  res.redirect('/dashboard');
});

// Dashboard (protected)
app.get('/dashboard', requireAuth, (req, res) => {
  const rawToken = req.cookies.access_token;
  const parts    = rawToken.split('.');
  const header   = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  const payload  = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  const issuedAt = new Date(payload.iat * 1000).toLocaleString();
  const expiresAt = new Date(payload.exp * 1000).toLocaleString();

  res.render('dashboard', {
    user: req.user,
    rawToken,
    header: JSON.stringify(header, null, 2),
    payload: JSON.stringify(payload, null, 2),
    issuedAt,
    expiresAt
  });
});

// Profile (protected)
app.get('/profile', requireAuth, (req, res) => {
  const rawToken = req.cookies.access_token;
  const parts    = rawToken.split('.');
  const header   = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  const payload  = JSON.parse(Buffer.from(parts[1], 'base64url').toString());

  const user = users.find(u => u.username === req.user.username);

  res.render('profile', {
    user: req.user,
    userRecord: user,
    header,
    payload,
    rawToken
  });
});

// JWT Decoder (public tool)
app.get('/decoder', (req, res) => {
  res.render('decoder', { decoded: null, error: null, rawToken: '' });
});

app.post('/decoder', (req, res) => {
  const { token } = req.body;
  if (!token || !token.trim()) {
    return res.render('decoder', { decoded: null, error: 'Please enter a JWT token', rawToken: '' });
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid JWT format');

    const header  = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());

    let isExpired = false;
    if (payload.exp) {
      isExpired = Date.now() / 1000 > payload.exp;
    }

    res.render('decoder', {
      decoded: {
        header:    JSON.stringify(header,  null, 2),
        payload:   JSON.stringify(payload, null, 2),
        signature: parts[2],
        isExpired
      },
      error: null,
      rawToken: token
    });
  } catch (e) {
    res.render('decoder', {
      decoded: null,
      error: 'Invalid JWT token: ' + e.message,
      rawToken: token
    });
  }
});

// Token Refresh
app.get('/refresh', (req, res) => {
  const refreshToken = req.cookies.refresh_token;

  if (!refreshToken) {
    return res.redirect('/login?msg=No refresh token found');
  }

  if (!refreshTokenStore.includes(refreshToken)) {
    return res.redirect('/login?msg=Invalid refresh token');
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    const payload = { username: decoded.username, email: decoded.email };
    const newAccessToken = generateAccessToken(payload);

    res.cookie('access_token', newAccessToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000,
      sameSite: 'strict'
    });

    res.redirect('/dashboard?msg=Token refreshed successfully!');
  } catch (err) {
    // Remove invalid refresh token
    refreshTokenStore = refreshTokenStore.filter(t => t !== refreshToken);
    res.clearCookie('refresh_token');
    res.redirect('/login?msg=Refresh token expired. Please login again.');
  }
});

// Logout
app.get('/logout', (req, res) => {
  const refreshToken = req.cookies.refresh_token;
  // Invalidate the refresh token
  refreshTokenStore = refreshTokenStore.filter(t => t !== refreshToken);

  res.clearCookie('access_token');
  res.clearCookie('refresh_token');
  res.redirect('/login?msg=Logged out successfully');
});

// API: verify token (for demo/learning)
app.post('/api/verify', (req, res) => {
  const { token } = req.body;
  if (!token) return res.json({ valid: false, error: 'No token provided' });

  try {
    const decoded = jwt.verify(token, ACCESS_SECRET);
    res.json({ valid: true, decoded });
  } catch (err) {
    res.json({ valid: false, error: err.message });
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('404');
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 JWT Demo running at http://localhost:${PORT}`);
});