# LastMinute AI 🚀

LastMinute AI is a beginner-friendly backend API built using **Node.js, Express.js, MongoDB (Mongoose), and the Google Gemini API**. 

It is designed to help students who study only a few hours before an exam. The application allows a student to upload a syllabus or class notes (PDF), parses the text, uses Gemini to generate a custom 10-question multiple-choice quiz, grades their submitted answers, and generates a personalized, AI-powered revision summary highlighting weak topics and a short study plan.

---

## 🌟 Features
* **PDF Upload & Text Extraction**: Accepts PDF files and extracts text dynamically using `pdf-parse`.
* **AI Quiz Generation**: Prompts the Google Gemini API to analyze the extracted notes and generate a structured 10-question Multiple Choice Quiz (MCQ) containing 4 options per question.
* **Quiz Retrieval**: Fetches active quizzes without exposing the correct answers.
* **Instant Grading**: Scores the submitted student answers and reveals the correct solutions.
* **AI Revision Summary**: Sends wrong answers and the original syllabus context back to Gemini to generate:
  * Weak topics the student needs to focus on.
  * Important concepts to revise.
  * An actionable, last-minute 2-hour study plan.
  * Five quick tips to score better in exams.
* **Attempt History**: Stores and tracks previous quiz attempts for all students.

---

## 🛠️ Tech Stack
* **Runtime**: [Node.js](https://nodejs.org/)
* **Framework**: [Express.js](https://expressjs.com/)
* **Database**: [MongoDB](https://www.mongodb.com/) (using [Mongoose ORM](https://mongoosejs.com/))
* **File Uploads**: [Multer](https://github.com/expressjs/multer)
* **PDF Parsing**: [pdf-parse](https://www.npmjs.com/package/pdf-parse)
* **AI Engine**: [Google Gemini API](https://ai.google.dev/) (via official `@google/generative-ai` SDK)
* **Configuration**: [dotenv](https://www.npmjs.com/package/dotenv)

---

## 📁 Project Folder Structure

```text
lastminute-ai/
├── scratch/                # Temporary verification and test scripts
│   ├── test-db-connection.js
│   └── test-pdf-parse.js
├── src/
│   ├── controllers/        # Handles HTTP request/response logic
│   │   ├── attemptController.js
│   │   ├── quizController.js
│   │   └── uploadController.js
│   ├── models/             # Mongoose database schemas
│   │   ├── Attempt.js
│   │   └── Quiz.js
│   ├── routes/             # Express routes configuration
│   │   └── routes.js
│   ├── services/           # Reusable helper services (PDF & Gemini)
│   │   ├── geminiService.js
│   │   └── pdfService.js
│   └── uploads/            # Temporary directory for uploaded PDFs
│       └── .gitkeep
├── .env                    # Environment variables configuration (ignored by git)
├── .gitignore              # Files to ignore in git repository
├── package.json            # Project dependencies and npm scripts
├── README.md               # Project documentation
└── server.js               # Application entrypoint
```

---

## 🚀 Installation & Setup

Follow these steps to run LastMinute AI locally:

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/lastminute-ai.git
cd lastminute-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a file named `.env` in the root of the project and define the following variables:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/lastminute-ai
GEMINI_API_KEY=your_actual_gemini_api_key_here
```
> **Note**: Replace `your_actual_gemini_api_key_here` with a API Key obtained from Google AI Studio.

### 4. Start the Application
* **Development Mode (with live reload via nodemon)**:
  ```bash
  npm run dev
  ```
* **Production Mode**:
  ```bash
  npm start
  ```

---

## 🔌 API Endpoints & Usage

### 1. Upload PDF and Generate Quiz
* **Endpoint**: `POST /upload`
* **Content-Type**: `multipart/form-data`
* **Request Body**:
  * `file`: (File, PDF format)
* **Example Request (using Curl)**:
  ```bash
  curl -X POST -F "file=@path/to/syllabus.pdf" http://localhost:5000/upload
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "message": "Quiz generated successfully!",
    "quizId": "65b98f237f3a8b248a31e84a",
    "title": "Introduction to Computer Science Quiz",
    "subject": "Computer Science",
    "questions": [
      {
        "questionIndex": 0,
        "question": "What is the primary role of a variable in programming?",
        "options": [
          "To store data values",
          "To loop indefinitely",
          "To design graphics",
          "To connect to database"
        ]
      }
      // ... 9 more questions
    ]
  }
  ```

---

### 2. Retrieve a Quiz
* **Endpoint**: `GET /quiz/:id`
* **URL Parameter**: `id` (The ID of the quiz returned from `/upload`)
* **Success Response (200 OK)**:
  > **Note**: Correct answers are omitted from this response.
  ```json
  {
    "quizId": "65b98f237f3a8b248a31e84a",
    "title": "Introduction to Computer Science Quiz",
    "subject": "Computer Science",
    "questions": [
      {
        "questionIndex": 0,
        "question": "What is the primary role of a variable in programming?",
        "options": [
          "To store data values",
          "To loop indefinitely",
          "To design graphics",
          "To connect to database"
        ]
      }
      // ... 9 more questions
    ]
  }
  ```

---

### 3. Submit Quiz Attempt & Get AI Feedback
* **Endpoint**: `POST /submit`
* **Content-Type**: `application/json`
* **Request Body**:
  ```json
  {
    "quizId": "65b98f237f3a8b248a31e84a",
    "studentName": "John Doe",
    "answers": [
      { "questionIndex": 0, "selectedAnswer": "To store data values" },
      { "questionIndex": 1, "selectedAnswer": "Incorrect Option" }
      // ... answers for other questions
    ]
  }
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "message": "Quiz submitted successfully!",
    "attemptId": "65b991cd7f3a8b248a31e852",
    "score": 8,
    "correctAnswers": [
      {
        "questionIndex": 0,
        "question": "What is the primary role of a variable in programming?",
        "correctAnswer": "To store data values"
      }
      // ... list of correct answers for all 10 questions
    ],
    "feedback": {
      "weakTopics": [
        "Recursion and base cases"
      ],
      "importantConcepts": [
        "Stack frame allocation in recursive calls",
        "Defining correct exit criteria (base cases)"
      ],
      "studyPlan": "Spend 45 minutes practicing basic recursive functions. Draw diagrams showing how execution moves up and down the call stack. Spend the remaining time writing simple recursive solvers for arrays.",
      "tips": [
        "Draw visual tree diagrams for recursive calls to trace values.",
        "Always define the base case first before writing the recursive step.",
        "Use console logs to monitor variable states inside recursive blocks.",
        "Solve smaller subproblems manually before writing code.",
        "Ensure every recursive path progresses towards the base case."
      ]
    }
  }
  ```

---

### 4. Fetch Attempt History
* **Endpoint**: `GET /history`
* **Success Response (200 OK)**:
  ```json
  [
    {
      "attemptId": "65b991cd7f3a8b248a31e852",
      "studentName": "John Doe",
      "quizTitle": "Introduction to Computer Science Quiz",
      "score": 8,
      "date": "2026-07-05T12:00:00.000Z"
    }
  ]
  ```

---

## 📷 Screenshots
*(Add your project interface or API client screenshots here!)*

*Uploading PDF through API Client:*
<!-- [Placeholder: API client screenshot of POST /upload] -->

*Viewing generated AI Revision Summary:*
<!-- [Placeholder: API client screenshot of POST /submit response] -->
