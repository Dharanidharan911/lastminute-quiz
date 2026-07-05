const { GoogleGenerativeAI } = require('@google/generative-ai');

// Helper to check if a valid API key is present
const isApiKeyConfigured = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  return apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE' && apiKey.trim().length > 0;
};

// Initialize Gemini API client
const getGenAIClient = () => {
  if (!isApiKeyConfigured()) {
    throw new Error('Google Gemini API Key is missing.');
  }
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
};

// Default high-quality questions for fallback if PDF is extremely short
const getDefaultMockQuestions = () => {
  return {
    questions: [
      {
        question: 'What is the primary purpose of study revision?',
        options: [
          'To memorize answers without understanding',
          'To identify knowledge gaps and reinforce long-term memory',
          'To feel stressed right before the exam',
          'To read the textbook cover to cover at a fast pace'
        ],
        correctAnswer: 'To identify knowledge gaps and reinforce long-term memory'
      },
      {
        question: 'Which of the following is considered an active recall studying method?',
        options: [
          'Re-reading highlighted textbook passages',
          'Watching course lecture videos repeatedly',
          'Testing yourself with flashcards or practice questions',
          'Copying lecture slides verbatim onto notes'
        ],
        correctAnswer: 'Testing yourself with flashcards or practice questions'
      },
      {
        question: 'How does spaced repetition assist in exam preparation?',
        options: [
          'It allows you to cram everything in the final 2 hours',
          'It distributes study sessions over time to fight the forgetting curve',
          'It eliminates the need for sleep',
          'It guarantees a perfect score without any effort'
        ],
        correctAnswer: 'It distributes study sessions over time to fight the forgetting curve'
      }
    ]
  };
};

/**
 * Dynamic offline generator that extracts sentences from PDF text,
 * blanks out key terms, and constructs options based on other text words.
 */
const generateMockQuiz = (syllabusText) => {
  console.log('[Mock Mode] Extracting dynamic questions directly from PDF text...');
  
  // Clean up whitespace
  const cleanText = syllabusText.replace(/\s+/g, ' ');
  
  // Split into potential sentences
  const sentences = cleanText
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 30 && s.length < 180); // filter for good sentence lengths

  const questions = [];
  
  // Try to find candidate academic and technical words to blank out
  const candidateKeywords = [
    'variables', 'function', 'class', 'object', 'database', 'physics', 'energy', 'force',
    'motion', 'history', 'computer', 'science', 'application', 'process', 'system', 'theory',
    'loops', 'recursion', 'design', 'development', 'programming', 'language', 'logic', 'html',
    'css', 'javascript', 'nodes', 'network', 'memory', 'cpu', 'react', 'express', 'mongodb'
  ];

  let sentenceIndex = 0;
  
  // Iterate through sentences to compile up to 10 questions
  while (questions.length < 10 && sentenceIndex < sentences.length) {
    const sentence = sentences[sentenceIndex];
    sentenceIndex++;

    // Extract individual words longer than 4 characters, omitting symbols
    const words = sentence
      .split(/\s+/)
      .map(w => w.replace(/[^a-zA-Z]/g, ''))
      .filter(w => w.length > 4);

    if (words.length < 4) continue;

    // 1. Try to find a high-priority technical keyword
    let targetWord = words.find(w => candidateKeywords.includes(w.toLowerCase()));
    
    // 2. Fall back to taking a medium word from the middle of the sentence
    if (!targetWord) {
      const midIndex = Math.floor(words.length / 2);
      targetWord = words[midIndex];
    }

    if (targetWord && targetWord.length > 3) {
      const correctAnswer = targetWord;
      
      // Replace the exact word in the sentence (case insensitive, full word bound)
      const escapedTarget = targetWord.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp('\\b' + escapedTarget + '\\b', 'i');
      const questionText = sentence.replace(regex, '__________');

      // Assert that a blank was created and is not a duplicate question
      if (questionText.includes('__________') && !questions.some(q => q.question.includes(questionText))) {
        
        // Find other words from the PDF to use as distractors (incorrect options)
        const distractors = new Set();
        let attempts = 0;
        
        while (distractors.size < 3 && attempts < 150) {
          attempts++;
          const randomSentence = sentences[Math.floor(Math.random() * sentences.length)];
          if (randomSentence) {
            const randomWords = randomSentence
              .split(/\s+/)
              .map(w => w.replace(/[^a-zA-Z]/g, ''))
              .filter(w => w.length > 4 && w.toLowerCase() !== correctAnswer.toLowerCase());
            
            if (randomWords.length > 0) {
              const selectedDistractor = randomWords[Math.floor(Math.random() * randomWords.length)];
              // Don't pick variations of the same word
              if (!selectedDistractor.toLowerCase().includes(correctAnswer.toLowerCase()) && 
                  !correctAnswer.toLowerCase().includes(selectedDistractor.toLowerCase())) {
                distractors.add(selectedDistractor);
              }
            }
          }
        }

        // Fill remaining options with standard terms if distractors are scarce
        const fallbackTerms = ['Analysis', 'Protocol', 'Structure', 'Concept', 'Dynamic', 'Framework', 'Syntax'];
        let fallbackIdx = 0;
        while (distractors.size < 3 && fallbackIdx < fallbackTerms.length) {
          const fallback = fallbackTerms[fallbackIdx];
          if (fallback.toLowerCase() !== correctAnswer.toLowerCase()) {
            distractors.add(fallback);
          }
          fallbackIdx++;
        }

        // Combine options and shuffle
        const options = Array.from(distractors);
        options.push(correctAnswer);
        options.sort(() => Math.random() - 0.5);

        questions.push({
          question: `Fill in the blank: "${questionText}"`,
          options: options,
          correctAnswer: correctAnswer
        });
      }
    }
  }

  // If PDF was too short or did not yield 10 questions, pad with default learning science questions
  const defaultMock = getDefaultMockQuestions();
  let defaultIdx = 0;
  while (questions.length < 10 && defaultIdx < defaultMock.questions.length) {
    const q = defaultMock.questions[defaultIdx];
    questions.push(q);
    defaultIdx++;
  }

  // Final fallback to 10 questions if still short
  while (questions.length < 10) {
    questions.push({
      question: `Review Concept: What is the main theme of the syllabus?`,
      options: ['Detailed Study', 'Overview Analysis', 'Subject Theory', 'Core Foundation'],
      correctAnswer: 'Core Foundation'
    });
  }

  return {
    title: 'Extracted Syllabus Quiz (Offline Mode)',
    subject: 'Syllabus Reading',
    questions: questions.slice(0, 10)
  };
};

/**
 * Local mockup generator for revision summary.
 */
const generateMockRevisionSummary = (score, incorrectQuestions) => {
  console.log('[Mock Mode] Generating offline revision summary...');
  
  // Extract weak words from wrong options
  const weakWords = incorrectQuestions.map(iq => iq.correctAnswer).slice(0, 3);
  
  return {
    weakTopics: weakWords.length > 0 ? weakWords : ['General Comprehension', 'Core Syllabus Details'],
    importantConcepts: weakWords.map(word => `Deep review of the keyword: "${word}"`),
    studyPlan: `Based on your score of ${score}/10, you have some knowledge gaps. Spend 30 minutes reading concepts around: ${weakWords.join(', ')}. Use the Feynman Technique: explain each term out loud in simple words. Get at least 7 hours of sleep before your exam.`,
    tips: [
      'Self-test with practice questions instead of just reading lines.',
      'Explain terms out loud in your own words to check understanding.',
      'Get 7-8 hours of sleep; sleep is when memories are locked in.',
      'Pay close attention to key definition boundaries during exams.',
      'Eliminate obviously incorrect multiple-choice options first.'
    ]
  };
};

/**
 * Generates a 10-question quiz from syllabus/notes text.
 * @param {string} syllabusText - The extracted syllabus or notes text.
 * @returns {Promise<Object>} - Parsed JSON object containing quiz details.
 */
const generateQuiz = async (syllabusText) => {
  if (!isApiKeyConfigured()) {
    return generateMockQuiz(syllabusText);
  }

  const genAI = getGenAIClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = `
Generate exactly 10 multiple choice questions from the provided syllabus/study notes text.
Each question must include:
- A clear question statement.
- Exactly four distinct options.
- The correct answer (which must exactly match one of the four options).

Make sure the quiz has a relevant title and describes the subject.
Syllabus/Study Notes Text:
${syllabusText}
`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      title: {
        type: 'STRING',
        description: 'A catchy, descriptive title for the quiz.'
      },
      subject: {
        type: 'STRING',
        description: 'The overall academic subject or topic name (e.g. Physics, History).'
      },
      questions: {
        type: 'ARRAY',
        description: 'An array of exactly 10 multiple choice questions.',
        items: {
          type: 'OBJECT',
          properties: {
            question: {
              type: 'STRING',
              description: 'The question text.'
            },
            options: {
              type: 'ARRAY',
              description: 'Exactly four multiple choice options.',
              items: { type: 'STRING' }
            },
            correctAnswer: {
              type: 'STRING',
              description: 'The correct answer. Must be identical to one of the four choices in options.'
            }
          },
          required: ['question', 'options', 'correctAnswer']
        }
      }
    },
    required: ['title', 'subject', 'questions']
  };

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    });

    const responseText = result.response.text();
    const quizData = JSON.parse(responseText);

    if (!quizData.questions || quizData.questions.length !== 10) {
      throw new Error(`Gemini generated ${quizData.questions?.length || 0} questions instead of 10.`);
    }

    return quizData;
  } catch (error) {
    throw new Error(`Failed to generate quiz via Gemini API: ${error.message}`);
  }
};

/**
 * Generates a last-minute revision summary based on syllabus and wrong answers.
 * @param {number} score - The student's score (out of 10).
 * @param {Array} incorrectQuestions - List of objects containing wrong questions and answers.
 * @param {string} syllabusText - The original syllabus text.
 * @returns {Promise<Object>} - Parsed JSON containing weak topics, important concepts, study plan, and tips.
 */
const generateRevisionSummary = async (score, incorrectQuestions, syllabusText) => {
  if (!isApiKeyConfigured()) {
    return generateMockRevisionSummary(score, incorrectQuestions);
  }

  const genAI = getGenAIClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = `
The student scored ${score}/10 on the quiz.
Based on the syllabus and their incorrect answers, identify:
- General topics the student is weak in.
- Important concepts they should revise.
- A concise, actionable last-minute study plan.
- Five quick tips for scoring better.

Keep the entire response short and under 300 words.

Syllabus/Context:
${syllabusText}

Incorrect Questions & Selected Answers:
${JSON.stringify(incorrectQuestions, null, 2)}
`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      weakTopics: {
        type: 'ARRAY',
        description: 'List of topics/areas where the student showed weakness.',
        items: { type: 'STRING' }
      },
      importantConcepts: {
        type: 'ARRAY',
        description: 'Specific concepts, definitions, or equations the student should revise.',
        items: { type: 'STRING' }
      },
      studyPlan: {
        type: 'STRING',
        description: 'A concise, actionable, last-minute study/revision plan (1-2 paragraphs max).'
      },
      tips: {
        type: 'ARRAY',
        description: 'Exactly five short tips to improve exam scores.',
        items: { type: 'STRING' }
      }
    },
    required: ['weakTopics', 'importantConcepts', 'studyPlan', 'tips']
  };

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    });

    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    throw new Error(`Failed to generate revision summary via Gemini API: ${error.message}`);
  }
};

module.exports = {
  generateQuiz,
  generateRevisionSummary
};
