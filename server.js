require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const routes = require('./src/routes/routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware for parsing JSON and urlencoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Log basic request information
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Register routes
app.use('/', routes);

// Base route for health check
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the LastMinute AI API!',
    status: 'Running'
  });
});

// Global error handling middleware (handles Multer errors and other unhandled exceptions)
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);

  // Check if it's a Multer file upload limit or format error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File is too large. Maximum size allowed is 10MB.' });
  }
  
  if (err.message === 'Only PDF files are allowed!') {
    return res.status(400).json({ error: err.message });
  }

  return res.status(500).json({
    error: 'An internal server error occurred: ' + err.message
  });
});

// Connect to MongoDB and start the server
const startServer = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/lastminute-ai';
  
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected successfully.');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Access API at: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
};

startServer();
