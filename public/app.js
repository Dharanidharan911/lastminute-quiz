// Global App Variables
let currentQuizId = null;
let currentQuizData = null;

// DOM Elements
const uploadSection = document.getElementById('upload-section');
const loadingSection = document.getElementById('loading-section');
const quizSection = document.getElementById('quiz-section');
const resultsSection = document.getElementById('results-section');

const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const selectedFileName = document.getElementById('selected-file-name');
const generateBtn = document.getElementById('generate-btn');

const quizTitle = document.getElementById('quiz-title');
const quizSubject = document.getElementById('quiz-subject');
const studentNameInput = document.getElementById('student-name');
const questionsContainer = document.getElementById('questions-container');
const quizForm = document.getElementById('quiz-form');
const cancelQuizBtn = document.getElementById('cancel-quiz-btn');

const scoreText = document.getElementById('score-text');
const scoreGreeting = document.getElementById('score-greeting');
const scoreAnalysis = document.getElementById('score-analysis');
const weakTopicsContainer = document.getElementById('weak-topics-container');
const conceptsList = document.getElementById('concepts-list');
const studyPlanText = document.getElementById('study-plan-text');
const tipsList = document.getElementById('tips-list');
const answersContainer = document.getElementById('answers-container');
const startNewBtn = document.getElementById('start-new-btn');

const historyContainer = document.getElementById('history-container');
const refreshHistoryBtn = document.getElementById('refresh-history-btn');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadHistory();
  setupEventListeners();
});

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Drag and Drop Events
  dropZone.addEventListener('click', () => fileInput.click());
  
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileSelected(e.target.files[0]);
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      fileInput.files = e.dataTransfer.files;
      handleFileSelected(e.dataTransfer.files[0]);
    }
  });

  // PDF Upload & Quiz Generation Form Submit
  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = fileInput.files[0];
    if (!file) return;
    
    await uploadAndGenerateQuiz(file);
  });

  // Quiz Form Submit
  quizForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const studentName = studentNameInput.value.trim();
    if (!studentName) {
      alert('Please enter your name before submitting.');
      studentNameInput.focus();
      return;
    }

    const answers = [];
    let allAnswered = true;

    for (let i = 0; i < 10; i++) {
      const selected = document.querySelector(`input[name="q-${i}"]:checked`);
      if (!selected) {
        allAnswered = false;
        break;
      }
      answers.push({
        questionIndex: i,
        selectedAnswer: selected.value
      });
    }

    if (!allAnswered) {
      if (!confirm('You have not answered all questions. Submit anyway?')) {
        return;
      }
    }

    await submitQuizAttempt(studentName, answers);
  });

  // Cancel Quiz Button
  cancelQuizBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to discard this quiz and start over?')) {
      showSection(uploadSection);
      resetUploadForm();
    }
  });

  // Start New Quiz / Upload New PDF
  startNewBtn.addEventListener('click', () => {
    showSection(uploadSection);
    resetUploadForm();
  });

  // Refresh History
  refreshHistoryBtn.addEventListener('click', loadHistory);
}

// --- Handler Functions ---

function handleFileSelected(file) {
  if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
    alert('Please upload a PDF file.');
    resetUploadForm();
    return;
  }
  selectedFileName.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
  generateBtn.disabled = false;
}

function resetUploadForm() {
  fileInput.value = '';
  selectedFileName.textContent = '';
  generateBtn.disabled = true;
  currentQuizId = null;
  currentQuizData = null;
}

function showSection(sectionToActivate) {
  [uploadSection, loadingSection, quizSection, resultsSection].forEach(sec => {
    sec.classList.remove('active');
    sec.classList.add('hidden');
  });
  sectionToActivate.classList.remove('hidden');
  sectionToActivate.classList.add('active');
}

// Simulated progress steps for better UX visual feedback
function animateProgress(steps, finalCallback) {
  let stepIndex = 0;
  const progressFill = document.getElementById('progress-fill');
  const loadingTitle = document.getElementById('loading-title');
  const loadingStatus = document.getElementById('loading-status');
  
  progressFill.style.width = '10%';

  const interval = setInterval(() => {
    if (stepIndex < steps.length) {
      loadingTitle.textContent = steps[stepIndex].title;
      loadingStatus.textContent = steps[stepIndex].status;
      progressFill.style.width = `${steps[stepIndex].pct}%`;
      stepIndex++;
    } else {
      clearInterval(interval);
      if (finalCallback) finalCallback();
    }
  }, 1200);
  
  return interval;
}

// --- API Calls ---

// Upload PDF and Call Backend to Parse & Generate Quiz
async function uploadAndGenerateQuiz(file) {
  showSection(loadingSection);
  
  const progressSteps = [
    { title: 'Parsing PDF...', status: 'Extracting text content using pdf-parse...', pct: 25 },
    { title: 'Calling Gemini API...', status: 'Sending extracted syllabus text to Gemini-1.5-flash...', pct: 50 },
    { title: 'Analyzing Concepts...', status: 'Generating 10 multiple choice questions with options...', pct: 75 },
    { title: 'Almost Ready...', status: 'Writing quiz details into MongoDB collections...', pct: 90 }
  ];

  let progressInterval = animateProgress(progressSteps);

  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch('/upload', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Server returned an error.');
    }

    // Capture IDs
    currentQuizId = data.quizId;
    currentQuizData = data;

    // Stop animation, complete progress, and switch to Quiz display
    clearInterval(progressInterval);
    document.getElementById('progress-fill').style.width = '100%';
    
    setTimeout(() => {
      renderQuiz(data);
      showSection(quizSection);
    }, 500);

  } catch (error) {
    clearInterval(progressInterval);
    alert('Failed to generate quiz: ' + error.message);
    showSection(uploadSection);
  }
}

// Render generated Quiz Questions in Step 2
function renderQuiz(quizData) {
  quizTitle.textContent = quizData.title;
  quizSubject.textContent = quizData.subject;
  studentNameInput.value = '';
  questionsContainer.innerHTML = '';

  quizData.questions.forEach((q, idx) => {
    const questionBlock = document.createElement('div');
    questionBlock.className = 'question-block';
    
    questionBlock.innerHTML = `
      <div class="question-text">
        <span class="question-num">Q${idx + 1}.</span>
        <span>${escapeHTML(q.question)}</span>
      </div>
      <div class="options-grid">
        ${q.options.map((opt, optIdx) => `
          <label class="option-label" onclick="selectOption(this, 'q-${idx}')">
            <input type="radio" name="q-${idx}" value="${escapeHTML(opt)}" required />
            <span>${escapeHTML(opt)}</span>
          </label>
        `).join('')}
      </div>
    `;
    
    questionsContainer.appendChild(questionBlock);
  });
}

// Option selector styling helper
window.selectOption = function(labelEl, radioName) {
  const siblingLabels = labelEl.parentElement.querySelectorAll('.option-label');
  siblingLabels.forEach(label => label.classList.remove('selected'));
  labelEl.classList.add('selected');
};

// Submit Quiz and Call Backend to Grade and Get Feedback
async function submitQuizAttempt(studentName, answers) {
  showSection(loadingSection);
  
  const progressSteps = [
    { title: 'Comparing Answers...', status: 'Calculating score against correct options...', pct: 30 },
    { title: 'Consulting Gemini...', status: 'Gemini is reviewing incorrect questions and compiling a study plan...', pct: 65 },
    { title: 'Writing Records...', status: 'Saving attempt history inside MongoDB collections...', pct: 85 }
  ];

  let progressInterval = animateProgress(progressSteps);

  try {
    const response = await fetch('/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quizId: currentQuizId,
        studentName: studentName,
        answers: answers
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Server error occurred during grading.');
    }

    clearInterval(progressInterval);
    document.getElementById('progress-fill').style.width = '100%';
    
    setTimeout(() => {
      renderResults(data, answers);
      loadHistory(); // Refresh history panel
      showSection(resultsSection);
    }, 500);

  } catch (error) {
    clearInterval(progressInterval);
    alert('Submission failed: ' + error.message);
    showSection(quizSection);
  }
}

// Render Grading Results & Revision plan in Step 3
function renderResults(resultsData, studentAnswers) {
  // 1. Set Score Ring
  scoreText.textContent = `${resultsData.score}/10`;
  
  // Custom ring color based on score
  const score = resultsData.score;
  const ring = document.querySelector('.score-ring');
  
  if (score >= 8) {
    ring.style.borderColor = 'var(--success)';
    scoreGreeting.textContent = 'Excellent Work! 🎉';
  } else if (score >= 5) {
    ring.style.borderColor = 'var(--warning)';
    scoreGreeting.textContent = 'Nice Attempt! 👍';
  } else {
    ring.style.borderColor = 'var(--error)';
    scoreGreeting.textContent = 'Keep Going! 💪';
  }

  // 2. Render Weak Topics badges
  weakTopicsContainer.innerHTML = '';
  if (resultsData.feedback.weakTopics && resultsData.feedback.weakTopics.length > 0) {
    resultsData.feedback.weakTopics.forEach(topic => {
      const badge = document.createElement('span');
      badge.className = 'badge-tag';
      badge.textContent = topic;
      weakTopicsContainer.appendChild(badge);
    });
  } else {
    weakTopicsContainer.innerHTML = '<p class="text-secondary">No major weaknesses identified. Great job!</p>';
  }

  // 3. Render Revision Concepts
  conceptsList.innerHTML = '';
  if (resultsData.feedback.importantConcepts && resultsData.feedback.importantConcepts.length > 0) {
    resultsData.feedback.importantConcepts.forEach(concept => {
      const li = document.createElement('li');
      li.textContent = concept;
      conceptsList.appendChild(li);
    });
  } else {
    conceptsList.innerHTML = '<li>All core concepts reviewed successfully.</li>';
  }

  // 4. Set Study Plan text
  studyPlanText.textContent = resultsData.feedback.studyPlan || 'Review your incorrect questions below and try again!';

  // 5. Render Study Tips
  tipsList.innerHTML = '';
  if (resultsData.feedback.tips && resultsData.feedback.tips.length > 0) {
    resultsData.feedback.tips.forEach((tip, idx) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="num-badge">${idx + 1}</span>
        <span>${escapeHTML(tip)}</span>
      `;
      tipsList.appendChild(li);
    });
  }

  // 6. Render Solutions Review Tab
  answersContainer.innerHTML = '';
  
  // Merge student answers with quiz questions and correct answers
  // resultsData.correctAnswers has: { questionIndex, question, correctAnswer }
  resultsData.correctAnswers.forEach(correctObj => {
    const idx = correctObj.questionIndex;
    
    // Find what the student selected
    const studentSelection = studentAnswers.find(sa => sa.questionIndex === idx);
    const selectedText = studentSelection ? studentSelection.selectedAnswer : 'No answer selected';
    const isCorrect = selectedText.trim().toLowerCase() === correctObj.correctAnswer.trim().toLowerCase();

    // Get the full question text from currentQuizData
    const qDetails = currentQuizData.questions.find(q => q.questionIndex === idx) || {};

    const answerCard = document.createElement('div');
    answerCard.className = `answer-card ${isCorrect ? 'correct-attempt' : 'incorrect-attempt'}`;
    
    answerCard.innerHTML = `
      <h4>Q${idx + 1}. ${escapeHTML(correctObj.question || qDetails.question || 'Question Details')}</h4>
      
      ${!isCorrect ? `
        <div class="student-choice">
          <strong>Your Answer:</strong> ${escapeHTML(selectedText)}
        </div>
      ` : ''}
      
      <div class="correct-choice">
        <strong>Correct Answer:</strong> ${escapeHTML(correctObj.correctAnswer)}
      </div>
    `;
    
    answersContainer.appendChild(answerCard);
  });

  // Reset tab to default
  switchTab('revision-tab');
}

// Switch between Revision Summary and Correct Solutions Tabs
window.switchTab = function(tabId) {
  const tabs = document.querySelectorAll('.tab-content');
  const buttons = document.querySelectorAll('.tab-btn');

  tabs.forEach(tab => {
    tab.classList.remove('active');
  });

  buttons.forEach(btn => {
    btn.classList.remove('active');
  });

  document.getElementById(tabId).classList.add('active');
  
  // Highlight clicked tab button
  if (tabId === 'revision-tab') {
    buttons[0].classList.add('active');
  } else {
    buttons[1].classList.add('active');
  }
};

// Fetch and Load Quiz Attempts History
async function loadHistory() {
  try {
    const response = await fetch('/history');
    if (!response.ok) {
      throw new Error('Failed to retrieve history logs.');
    }

    const data = await response.json();
    historyContainer.innerHTML = '';

    if (data.length === 0) {
      historyContainer.innerHTML = '<div class="history-empty">No attempts found yet. Make a quiz and take it!</div>';
      return;
    }

    data.forEach(item => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      
      // Determine score styling class
      let scoreClass = 'low';
      if (item.score >= 8) {
        scoreClass = 'high';
      } else if (item.score >= 5) {
        scoreClass = 'medium';
      }

      const formattedDate = new Date(item.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      historyItem.innerHTML = `
        <div class="history-item-top">
          <span class="history-name">${escapeHTML(item.studentName)}</span>
          <span class="history-score ${scoreClass}">${item.score}/10</span>
        </div>
        <div class="history-quiz-title" title="${escapeHTML(item.quizTitle)}">${escapeHTML(item.quizTitle)}</div>
        <div class="history-date">${formattedDate}</div>
      `;
      
      historyContainer.appendChild(historyItem);
    });

  } catch (error) {
    console.error('Error loading history:', error);
    historyContainer.innerHTML = '<div class="history-empty" style="color:var(--error)">Error loading history logs.</div>';
  }
}

// Utility function to escape HTML special characters
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
