const express = require("express");
const {
  registerUser,
  loginUser,
  getAllUsers,
  DeleteUser,
  UpdateUser,
  getSingleUser,
} = require("../controller/authcontroller");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/users", getAllUsers);
router.delete("/:id", DeleteUser);
router.put("/:id", UpdateUser);
router.get("/:id", getSingleUser);

module.exports = router;
