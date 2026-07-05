const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const geminiService = require('../services/geminiService');

/**
 * Controller to grade quiz submissions and generate an AI revision summary.
 * POST /submit
 */
const submitQuiz = async (req, res) => {
  const { quizId, studentName, answers } = req.body;

  // Basic validation
  if (!quizId) {
    return res.status(400).json({ error: 'Quiz ID is required.' });
  }
  if (!studentName || studentName.trim().length === 0) {
    return res.status(400).json({ error: 'Student name is required.' });
  }
  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: 'Answers must be provided as an array.' });
  }

  try {
    // 1. Retrieve the quiz
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found.' });
    }

    // 2. Score the attempt and track wrong answers
    let score = 0;
    const incorrectQuestions = [];
    const correctAnswers = [];

    quiz.questions.forEach((q, idx) => {
      // Find matching student answer by index
      const studentAnsObj = answers.find(a => a.questionIndex === idx);
      const selectedAnswer = studentAnsObj ? studentAnsObj.selectedAnswer : '';

      // Perform comparison
      const isCorrect = (selectedAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase());
      if (isCorrect) {
        score++;
      } else {
        incorrectQuestions.push({
          questionIndex: idx,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          selectedAnswer: selectedAnswer || 'Not answered'
        });
      }

      // Add to response list
      correctAnswers.push({
        questionIndex: idx,
        question: q.question,
        correctAnswer: q.correctAnswer
      });
    });

    // 3. Generate AI Revision Summary using Gemini
    let feedback = {
      weakTopics: [],
      importantConcepts: [],
      studyPlan: '',
      tips: [],
      rawFeedbackText: ''
    };

    try {
      // Only request revision summary if student had incorrect answers
      if (incorrectQuestions.length > 0) {
        const aiSummary = await geminiService.generateRevisionSummary(
          score,
          incorrectQuestions,
          quiz.syllabusText
        );
        feedback.weakTopics = aiSummary.weakTopics || [];
        feedback.importantConcepts = aiSummary.importantConcepts || [];
        feedback.studyPlan = aiSummary.studyPlan || '';
        feedback.tips = aiSummary.tips || [];
      } else {
        feedback.studyPlan = 'Congratulations! You scored 10/10! You have a perfect understanding of this syllabus. Just keep reviewing your notes and get a good night\'s sleep.';
        feedback.tips = [
          'Stay calm and confident.',
          'Read questions carefully on the exam.',
          'Manage your time well during the test.',
          'Double-check your answers if time permits.',
          'Get a full night of sleep before the exam day.'
        ];
      }
    } catch (geminiError) {
      console.error('Gemini Feedback generation failed:', geminiError);
      feedback.studyPlan = 'Congratulations on finishing the quiz! We encountered a temporary error generating your revision summary. Please review your correct/incorrect answers below.';
      feedback.rawFeedbackText = `AI Revision Summary error: ${geminiError.message}`;
    }

    // 4. Save Attempt in MongoDB
    const attempt = new Attempt({
      quizId,
      studentName,
      answers: answers.map(a => ({
        questionIndex: a.questionIndex,
        selectedAnswer: a.selectedAnswer
      })),
      score,
      feedback
    });

    const savedAttempt = await attempt.save();

    // 5. Return Results
    return res.status(201).json({
      message: 'Quiz submitted successfully!',
      attemptId: savedAttempt._id,
      score: savedAttempt.score,
      correctAnswers,
      feedback: savedAttempt.feedback
    });

  } catch (error) {
    console.error('Error in submitQuiz:', error);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid Quiz ID format.' });
    }
    return res.status(500).json({ error: 'An error occurred while submitting the quiz: ' + error.message });
  }
};

/**
 * Controller to fetch quiz attempt history.
 * GET /history
 */
const getHistory = async (req, res) => {
  try {
    // Find all attempts, populate the quiz details (mainly the title)
    const attempts = await Attempt.find()
      .populate('quizId', 'title')
      .sort({ createdAt: -1 });

    // Format the response history
    const historyList = attempts.map(attempt => ({
      attemptId: attempt._id,
      studentName: attempt.studentName,
      quizTitle: attempt.quizId ? attempt.quizId.title : 'Deleted Quiz',
      score: attempt.score,
      date: attempt.createdAt
    }));

    return res.status(200).json(historyList);
  } catch (error) {
    console.error('Error in getHistory:', error);
    return res.status(500).json({ error: 'An error occurred while fetching history: ' + error.message });
  }
};

module.exports = {
  submitQuiz,
  getHistory
};
