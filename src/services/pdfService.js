const fs = require('fs');
const pdf = require('pdf-parse');

/**
 * Extracts plain text from a PDF file.
 * @param {string} filePath - Absolute or relative path to the PDF file.
 * @returns {Promise<string>} - The extracted plain text content.
 */
const extractText = async (filePath) => {
  try {
    // Read the PDF file into a buffer
    const dataBuffer = fs.readFileSync(filePath);
    
    // Parse the PDF data
    const data = await pdf(dataBuffer);
    
    // Return extracted text
    return data.text;
  } catch (error) {
    throw new Error(`Failed to extract text from PDF: ${error.message}`);
  }
};

module.exports = {
  extractText
};
