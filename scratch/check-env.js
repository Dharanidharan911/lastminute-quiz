console.log('Checking environment variables...');
console.log('process.env.GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? 'FOUND (starts with ' + process.env.GEMINI_API_KEY.substring(0, 5) + '...)' : 'NOT FOUND');
console.log('process.env.GOOGLE_API_KEY:', process.env.GOOGLE_API_KEY ? 'FOUND (starts with ' + process.env.GOOGLE_API_KEY.substring(0, 5) + '...)' : 'NOT FOUND');
