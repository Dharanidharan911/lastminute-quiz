const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
  console.error('Error: GEMINI_API_KEY is not set in .env file.');
  process.exit(1);
}

console.log('API Key configured. Starts with:', apiKey.substring(0, 5) + '...');

const genAI = new GoogleGenerativeAI(apiKey);

async function checkModels() {
  try {
    console.log('Attempting simple content generation with gemini-1.5-flash...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('Hello! Tell me in one word if this works.');
    console.log('Success! Response:', result.response.text().trim());
  } catch (err) {
    console.error('\ngemini-1.5-flash test failed:');
    console.error(err.message);
    
    console.log('\nAttempting content generation with gemini-2.5-flash...');
    try {
      const model25 = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const result25 = await model25.generateContent('Hello! Tell me in one word if this works.');
      console.log('Success with gemini-2.5-flash! Response:', result25.response.text().trim());
      console.log('\nSUGGESTION: We should switch the model in our code to "gemini-2.5-flash".');
    } catch (err2) {
      console.error('\ngemini-2.5-flash test also failed:');
      console.error(err2.message);
      
      console.log('\n--- DIAGNOSIS ---');
      if (apiKey.startsWith('AIzaSy')) {
        console.log('Your key format (starting with AIzaSy) is correct.');
        console.log('This error usually means:');
        console.log('1. The "Generative Language API" is not enabled in your Google Cloud Project console.');
        console.log('2. The API key has restriction settings that prevent accessing the Generative Language API.');
      } else {
        console.log('WARNING: Your API key does not start with the standard Google developer key prefix "AIzaSy".');
        console.log('Please make sure you copied the correct API Key from Google AI Studio (https://aistudio.google.com/).');
      }
    }
  }
}

checkModels();
