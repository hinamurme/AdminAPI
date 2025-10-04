// routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../model/userModel');
const authMiddleware = require('../middleware/authMiddleware');

// Get all users (protected route)
router.get('/users', authMiddleware, async (req, res) => {
  try {
    const users = await User.find().select('-password'); // Exclude passwords
    res.json({
      success: true,
      data: users,
      message: 'Users fetched successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Delete user (protected route)
router.delete('/users/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;