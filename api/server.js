const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Redis = require('ioredis');

const app = express();
app.use(express.json());



// Env
const PORT = process.env.APP_PORT || 3000;

// Postgres Pool
const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  port: process.env.DB_PORT,
});

// Redis
const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
});

// Health check
app.get('/health', async (req, res) => {
  const result = await pool.query('SELECT NOW()');
  res.json({ status: 'OK', db_time: result.rows[0].now });
});

// Auth Routes
app.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    'INSERT INTO users (name, email, password) VALUES ($1,$2,$3) RETURNING id,email',
    [name, email, hashedPassword]
  );

  res.json(result.rows[0]);
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const result = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  if (result.rows.length === 0) return res.status(401).json({ message: 'Invalid email' });

  const user = result.rows[0];
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return res.status(401).json({ message: 'Invalid password' });

  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// Auth Middleware
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: 'No token provided' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Rides Routes with Redis Cache
app.get('/rides', async (req, res) => {
  const cacheKey = 'rides_all';
  const cached = await redis.get(cacheKey);
  if (cached) return res.json(JSON.parse(cached));

  const result = await pool.query(`
    SELECT rides.*, users.name 
    FROM rides 
    JOIN users ON users.id = rides.user_id
  `);

  await redis.set(cacheKey, JSON.stringify(result.rows), 'EX', 60);
  res.json(result.rows);
});

app.post('/rides', authMiddleware, async (req, res) => {
  const { from_location, to_location } = req.body;

  const result = await pool.query(
    'INSERT INTO rides (user_id, from_location, to_location) VALUES ($1,$2,$3) RETURNING *',
    [req.user.id, from_location, to_location]
  );

  // Clear cache after insert
  await redis.del('rides_all');

  res.json(result.rows[0]);
});

// Start Server
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
