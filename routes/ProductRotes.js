const express = require("express");
const router = express.Router();
const {
  addProduct,
  getProducts,
  getProductsByCategory,
  getProductById,
  updateProduct,
  deleteProduct,
} = require("../controller/productcontroller");

// Routes
router.post("/", addProduct);
router.get("/", getProducts);
router.get("/category/:cat", getProductsByCategory);
router.get("/:id", getProductById);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

module.exports = router;
