const express = require('express');
const router = express.Router();
const dashboardController = require('../controller/DashboardController');

// Dashboard routes

router.get('/stats', dashboardController.getDashboardStats);
router.get('/activities', dashboardController.getRecentActivities);
router.get('/chart-data', dashboardController.getChartData);
router.get('/overview', dashboardController.getDashboardData);
router.get('/categories', dashboardController.getCategoryStats);

module.exports = router;