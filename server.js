const express = require("express");
const mongoose = require("mongoose");
const path = require('path');
const multer = require('multer');
const cors = require("cors");
const dotenv = require("dotenv");

const productRoutes = require("./routes/ProductRotes.js");
const ApiProductRoutes = require("./routes/ApiProductRoutes.js");
const authRoutes = require("./routes/authRoutes");
const DashboardRoutes = require("./routes/DashboardRoutes.js");
const authMiddleware = require("./middleware/authMiddleware");
const bodyParser = require("body-parser");

dotenv.config();

const app = express();

// ------------------- MIDDLEWARE -------------------
app.use(cors());
app.use(express.json());
app.use(bodyParser.json({ limit: "10mb" }));
app.use(bodyParser.urlencoded({ limit: "10mb", extended: true }));

// ------------------- MONGO CONNECTION -------------------
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ DB connection error:", err));

// ------------------- ROUTES -------------------
const IMAGES_DIR = path.join(__dirname, 'Public', 'images');
app.use('/images', express.static(IMAGES_DIR)); 

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, IMAGES_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit - adjust as needed
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const isAllowed = allowed.test(file.mimetype) && allowed.test(path.extname(file.originalname).toLowerCase());
    if (isAllowed) return cb(null, true);
    cb(new Error('Only image files are allowed (jpeg, png, gif, webp)'));
  }
});

app.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  // Return the public image URL path (relative). Client can prepend the hostname.
  const imagePath = `/images/${req.file.filename}`;
  res.json({ message: 'Upload successful', imagePath });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
  next();
});

// Auth routes (register/login)
app.use("/auth", authRoutes);
app.use("/products", authMiddleware, productRoutes);
app.use("/api/products", ApiProductRoutes);
app.use("/api/dashboard", DashboardRoutes);

// ------------------- ERROR HANDLER -------------------
app.use((err, req, res, next) => {
  console.error("🔥 Error:", err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

// ------------------- SERVER -------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
