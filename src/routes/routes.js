const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import controllers
const uploadController = require('../controllers/uploadController');
const quizController = require('../controllers/quizController');
const attemptController = require('../controllers/attemptController');

// Ensure uploads folder exists in src/uploads
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Set up storage for Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate a unique filename using timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// Filter to accept only PDF uploads
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf' || path.extname(file.originalname).toLowerCase() === '.pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed!'), false);
  }
};

// Initialize Multer upload middleware
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB limit
});

// API Routes

// 1. Upload PDF and generate quiz
router.post('/upload', upload.single('file'), uploadController.uploadPDF);

// 2. Get quiz by ID (without answers)
router.get('/quiz/:id', quizController.getQuiz);

// 3. Submit quiz attempt
router.post('/submit', attemptController.submitQuiz);

// 4. Get all attempt history
router.get('/history', attemptController.getHistory);

module.exports = router;
