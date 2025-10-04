const User = require("../model/userModel");
const UserEcom = require("../model/UserE-com");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
    });

    await user.save();

    // Return user data without password
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    res.status(201).json({
      message: "User registered successfully ✅",
      user: userResponse,
    });
  } catch (error) {
    console.error("Registration error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already exists" });
    }
    res.status(500).json({ error: "Server error during registration" });
  }
};
// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Generate token
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" } // Extended token expiry
    );

    // User data without password
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    res.json({
      message: "Login successful ✅",
      data: {
        token,
        user: userResponse,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
};
const getAllUsers = async (req, res) => {
  try {
    const UserData = await UserEcom.find();
    res.json({
      message: "get User Data successful ✅",
      data: UserData,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
};
const DeleteUser = async (req, res) => {
  try {
    const id = req.params.id;
    const User = await UserEcom.findByIdAndDelete(id);
    res.json({
      message: "User Deleted",
      data: User,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
};
const UpdateUser = async (req, res) => {
  try {
    const User = await UserEcom.findByIdAndUpdate(req.params.id, req.body);
    res.json({
      message: "User Updated",
      data: User,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
};
const getSingleUser=async(req,res)=>{
  try{
     const id = req.params.id;
    const User = await UserEcom.findById(id);
    res.json({
      message: "SingleUser Get",
      data: User,
    });
  }catch(error){
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
  }


module.exports = {
  registerUser,
  loginUser,
  getAllUsers,
  DeleteUser,
  UpdateUser,
  getSingleUser,
};
