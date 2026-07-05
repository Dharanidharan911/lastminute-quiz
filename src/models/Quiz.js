const mongoose = require('mongoose');

// Define Schema for individual quiz questions
const QuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  options: {
    type: [String],
    validate: {
      validator: function (v) {
        return Array.isArray(v) && v.length === 4;
      },
      message: 'A question must have exactly 4 options.'
    },
    required: true
  },
  correctAnswer: {
    type: String,
    required: true
  }
});

// Define Quiz Schema
const QuizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  questions: {
    type: [QuestionSchema],
    validate: {
      validator: function (v) {
        return Array.isArray(v) && v.length === 10;
      },
      message: 'A quiz must contain exactly 10 questions.'
    },
    required: true
  },
  syllabusText: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Quiz', QuizSchema);
