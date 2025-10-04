const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,   // no duplicate emails
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,   // security: min length
    },
  },
  { timestamps: true }
);

const User = mongoose.model("UserEcom", userSchema);
module.exports = User;
