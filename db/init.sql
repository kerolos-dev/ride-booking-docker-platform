DROP TABLE IF EXISTS rides;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);

CREATE TABLE rides (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  from_location TEXT,
  to_location TEXT
);
