const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const testPdfPath = path.join(__dirname, 'test-syllabus.pdf');
const samplePdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
const PORT = 5001; // Use a different port for testing to avoid conflicts

let serverProcess = null;

// Download a real PDF file for testing
const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download sample PDF: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve());
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
};

// Start the Express server as a subprocess
const startServer = () => {
  return new Promise((resolve, reject) => {
    console.log(`Starting server on port ${PORT}...`);
    
    // Set PORT in env for the spawned server
    const env = { ...process.env, PORT: PORT.toString(), MONGO_URI: 'mongodb://localhost:27017/lastminute-ai-test' };
    
    serverProcess = spawn('node', [path.join(__dirname, '../server.js')], { env });
    
    let started = false;

    serverProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`[Server] ${output.trim()}`);
      if (output.includes('Server is running on port') && !started) {
        started = true;
        resolve();
      }
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`[Server Error] ${data.toString().trim()}`);
    });

    serverProcess.on('error', (err) => {
      if (!started) reject(err);
    });

    serverProcess.on('close', (code) => {
      console.log(`Server process closed with code ${code}`);
    });
  });
};

// Custom multipart/form-data upload using raw HTTP
const uploadPDF = (filePath) => {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const filename = path.basename(filePath);
    const fileData = fs.readFileSync(filePath);

    // Build raw multipart body
    const header = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;
    const bodyLength = header.length + fileData.length + footer.length;

    const req = http.request({
      host: 'localhost',
      port: PORT,
      path: '/upload',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyLength
      }
    }, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          reject(new Error(`Failed to parse upload response: ${responseBody}`));
        }
      });
    });

    req.on('error', (err) => reject(err));

    // Write multipart parts
    req.write(header);
    req.write(fileData);
    req.write(footer);
    req.end();
  });
};

// Helper for HTTP GET requests returning JSON
const getJSON = (urlPath) => {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}${urlPath}`, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          reject(new Error(`Failed to parse GET response from ${urlPath}: ${body}`));
        }
      });
    }).on('error', (err) => reject(err));
  });
};

// Helper for HTTP POST requests returning JSON
const postJSON = (urlPath, payload) => {
  return new Promise((resolve, reject) => {
    const dataString = JSON.stringify(payload);
    
    const req = http.request({
      host: 'localhost',
      port: PORT,
      path: urlPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataString)
      }
    }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          reject(new Error(`Failed to parse POST response from ${urlPath}: ${body}`));
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.write(dataString);
    req.end();
  });
};

// Core test runner
const runTests = async () => {
  try {
    // 1. Download test PDF
    console.log('Downloading standard sample PDF...');
    await downloadFile(samplePdfUrl, testPdfPath);
    console.log('Test PDF downloaded.');

    // 2. Start the backend server
    await startServer();
    console.log('Server started successfully.');

    // 3. Test POST /upload
    console.log('\n--- Test 1: Upload PDF (POST /upload) ---');
    const uploadRes = await uploadPDF(testPdfPath);
    console.log('Status Code:', uploadRes.status);
    console.log('Response Message:', uploadRes.data.message);
    console.log('Generated Quiz ID:', uploadRes.data.quizId);
    console.log('Number of questions generated:', uploadRes.data.questions?.length);
    
    if (uploadRes.status !== 201 || !uploadRes.data.quizId || uploadRes.data.questions?.length !== 10) {
      throw new Error('POST /upload test failed!');
    }
    const quizId = uploadRes.data.quizId;

    // 4. Test GET /quiz/:id
    console.log('\n--- Test 2: Fetch Quiz (GET /quiz/:id) ---');
    const getQuizRes = await getJSON(`/quiz/${quizId}`);
    console.log('Status Code:', getQuizRes.status);
    console.log('Quiz Title:', getQuizRes.data.title);
    
    // Check that correctAnswer field does NOT exist in questions
    const questionKeys = Object.keys(getQuizRes.data.questions[0]);
    console.log('Question keys in response (should not include "correctAnswer"):', questionKeys);
    
    if (getQuizRes.status !== 200 || questionKeys.includes('correctAnswer')) {
      throw new Error('GET /quiz/:id test failed (Answers were leaked or quiz was not found)!');
    }

    // 5. Test POST /submit
    console.log('\n--- Test 3: Submit Answers & Get AI Summary (POST /submit) ---');
    const submitPayload = {
      quizId: quizId,
      studentName: 'Alice Test',
      answers: [
        { questionIndex: 0, selectedAnswer: 'Incorrect Answer Option A' },
        { questionIndex: 1, selectedAnswer: 'Incorrect Answer Option B' },
        { questionIndex: 2, selectedAnswer: 'Incorrect Answer Option C' }
        // Remaining are left blank (unanswered), which counts as incorrect
      ]
    };
    
    const submitRes = await postJSON('/submit', submitPayload);
    console.log('Status Code:', submitRes.status);
    console.log('Student Score:', submitRes.data.score);
    console.log('Weak Topics:', submitRes.data.feedback?.weakTopics);
    console.log('Important Concepts:', submitRes.data.feedback?.importantConcepts);
    console.log('Revision Study Plan (First 150 chars):', submitRes.data.feedback?.studyPlan?.substring(0, 150) + '...');
    
    if (submitRes.status !== 201 || submitRes.data.score === undefined || !submitRes.data.feedback) {
      throw new Error('POST /submit test failed!');
    }

    // 6. Test GET /history
    console.log('\n--- Test 4: Fetch Attempt History (GET /history) ---');
    const historyRes = await getJSON('/history');
    console.log('Status Code:', historyRes.status);
    console.log('Total History items retrieved:', historyRes.data.length);
    console.log('First History record:', historyRes.data[0]);

    if (historyRes.status !== 200 || historyRes.data.length === 0) {
      throw new Error('GET /history test failed!');
    }

    console.log('\n=============================================');
    console.log('🎉 SUCCESS: All backend endpoints (upload, quiz, submit, history), Mongoose database connections, and services are fully functioning!');
    console.log('=============================================');

  } catch (error) {
    console.error('\n❌ INTEGRATION TEST FAILED:', error.message);
  } finally {
    // Cleanup files
    if (fs.existsSync(testPdfPath)) {
      fs.unlinkSync(testPdfPath);
      console.log('Cleaned up test PDF.');
    }
    
    // Stop server
    if (serverProcess) {
      console.log('Stopping server process...');
      serverProcess.kill('SIGINT');
    }
  }
};

runTests();
