const fs = require('fs');
const path = require('path');
const https = require('https');
const pdfService = require('../src/services/pdfService');

const testPdfPath = path.join(__dirname, 'sample.pdf');
const samplePdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download sample PDF, status code: ${response.statusCode}`));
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

const run = async () => {
  try {
    console.log(`Downloading standard sample PDF from: ${samplePdfUrl}`);
    await downloadFile(samplePdfUrl, testPdfPath);
    console.log('Download complete. Saved to:', testPdfPath);

    console.log('Running pdfService.extractText on sample PDF...');
    const text = await pdfService.extractText(testPdfPath);
    
    console.log('\n--- Extracted Text Preview (First 500 chars) ---');
    console.log(text.trim().substring(0, 500));
    console.log('-------------------------------------------------\n');

    if (text.length > 0) {
      console.log('Success: PDF text extraction works perfectly!');
    } else {
      console.log('Error: Extracted text is empty.');
    }

  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    // Clean up
    if (fs.existsSync(testPdfPath)) {
      fs.unlinkSync(testPdfPath);
      console.log('Cleaned up sample PDF.');
    }
  }
};

run();
