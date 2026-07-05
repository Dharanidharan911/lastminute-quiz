const mongoose = require('mongoose');
require('dotenv').config();

const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/lastminute-ai';

console.log(`Attempting to connect to MongoDB at: ${mongoUri}`);

mongoose.connect(mongoUri)
  .then(() => {
    console.log('Success: Connected to MongoDB successfully!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error: Failed to connect to MongoDB.');
    console.error(err.message);
    process.exit(1);
  });
