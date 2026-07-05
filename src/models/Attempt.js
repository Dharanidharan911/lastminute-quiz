const mongoose = require('mongoose');

// Define Schema for student answers
const AnswerSchema = new mongoose.Schema({
  questionIndex: {
    type: Number,
    required: true,
    min: 0,
    max: 9
  },
  selectedAnswer: {
    type: String,
    required: true
  }
});

// Define Schema for AI Feedback (Revision Summary)
const FeedbackSchema = new mongoose.Schema({
  weakTopics: {
    type: [String],
    default: []
  },
  importantConcepts: {
    type: [String],
    default: []
  },
  studyPlan: {
    type: String,
    default: ''
  },
  tips: {
    type: [String],
    default: []
  },
  rawFeedbackText: {
    type: String,
    default: ''
  }
});

// Define Attempt Schema
const AttemptSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  studentName: {
    type: String,
    required: true,
    trim: true
  },
  answers: {
    type: [AnswerSchema],
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 10
  },
  feedback: {
    type: FeedbackSchema,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Attempt', AttemptSchema);
