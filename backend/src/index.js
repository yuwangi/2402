const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const morgan = require('morgan');

const prisma = new PrismaClient();
const app = express();
const port = process.env.PORT || 8402;

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/uploads', express.static(uploadDir));

// Configure multer for storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({ 
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
});

// Upload endpoint
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '未选择文件' });
    }

    const { originalname, mimetype, size, path: filePath } = req.file;

    // Save record to database
    const record = await prisma.fileRecord.create({
      data: {
        filename: originalname,
        mimetype,
        size,
        path: filePath,
      },
    });

    res.json({
      success: true,
      message: '上传成功',
      data: record,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: '服务器内部错误', error: error.message });
  }
});

// Get all uploads
app.get('/api/files', async (req, res) => {
  try {
    const files = await prisma.fileRecord.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: files });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取文件列表失败' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Backend server running at http://0.0.0.0:${port}`);
});
