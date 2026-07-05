const fs = require('fs');
const pdfService = require('../services/pdfService');
const geminiService = require('../services/geminiService');
const Quiz = require('../models/Quiz');

/**
 * Controller to handle PDF upload and quiz generation.
 * POST /upload
 */
const uploadPDF = async (req, res) => {
  // Check if file is provided
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file uploaded. Please upload a PDF file.' });
  }

  const filePath = req.file.path;

  try {
    // 1. Extract text from PDF
    const extractedText = await pdfService.extractText(filePath);
    
    if (!extractedText || extractedText.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Could not extract any readable text from the uploaded PDF. Ensure the PDF is not scanned or empty.' 
      });
    }

    // 2. Generate Quiz using Gemini
    const quizData = await geminiService.generateQuiz(extractedText);

    // 3. Save Quiz in MongoDB (including syllabus text for later scoring and revision plans)
    const newQuiz = new Quiz({
      title: quizData.title,
      subject: quizData.subject,
      questions: quizData.questions,
      syllabusText: extractedText
    });

    const savedQuiz = await newQuiz.save();

    // 4. Return Quiz ID and the questions (without correct answers) to the client
    const clientQuestions = savedQuiz.questions.map((q, idx) => ({
      questionIndex: idx,
      question: q.question,
      options: q.options
    }));

    return res.status(201).json({
      message: 'Quiz generated successfully!',
      quizId: savedQuiz._id,
      title: savedQuiz.title,
      subject: savedQuiz.subject,
      questions: clientQuestions
    });

  } catch (error) {
    console.error('Error in uploadPDF:', error);
    return res.status(500).json({ 
      error: 'An error occurred during quiz generation: ' + error.message 
    });
  } finally {
    // Always clean up the temporary file from the uploads directory
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (cleanupError) {
      console.error('Failed to delete temporary upload file:', cleanupError);
    }
  }
};

module.exports = {
  uploadPDF
};
