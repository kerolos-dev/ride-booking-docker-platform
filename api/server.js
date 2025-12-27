const express = require('express');

const app = express();
const PORT = 3000;

app.use(express.json());

// Health check (مهم جدًا في الشغل)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Ride Booking API' });
});

app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});

