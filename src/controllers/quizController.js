const Quiz = require('../models/Quiz');

/**
 * Controller to fetch quiz details without answers.
 * GET /quiz/:id
 */
const getQuiz = async (req, res) => {
  const { id } = req.params;

  try {
    // Find quiz by ID
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found.' });
    }

    // Map questions to omit correctAnswer field
    const clientQuestions = quiz.questions.map((q, idx) => ({
      questionIndex: idx,
      question: q.question,
      options: q.options
    }));

    // Return clean JSON
    return res.status(200).json({
      quizId: quiz._id,
      title: quiz.title,
      subject: quiz.subject,
      questions: clientQuestions
    });

  } catch (error) {
    console.error('Error in getQuiz:', error);
    // Handle invalid MongoDB ObjectId format
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid Quiz ID format.' });
    }
    return res.status(500).json({ error: 'An error occurred while retrieving the quiz: ' + error.message });
  }
};

module.exports = {
  getQuiz
};
