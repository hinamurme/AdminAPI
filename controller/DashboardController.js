const Product = require("../model/productModel");
const UserEcom = require("../model/userModel"); // Make sure this path is correct

const dashboardController = {
  // Get dashboard overview statistics
  getDashboardStats: async (req, res) => {
    try {
      // Get counts from database
      const totalUsers = await UserEcom.countDocuments();
      const totalProducts = await Product.countDocuments();

      // Calculate total revenue from products (using new_price as current price)
      // This is a simplified calculation - adjust based on your business logic
      const revenueResult = await Product.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$new_price" },
          },
        },
      ]);
      const totalRevenue =
        revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

      // Calculate total "orders" (this could be based on product sales count if you have that field)
      // For now, using a mock value or you can add a salesCount field to products
      const totalOrders = totalProducts * 10; // Mock calculation - replace with actual logic

      // Calculate percentage changes
      const userChange = await calculatePercentageChange(UserEcom, "users");
      const revenueChange = await calculatePercentageChange(Product, "revenue");
      const orderChange = 12; // Mock value since we don't have orders
      const productChange = await calculatePercentageChange(
        Product,
        "products"
      );

      const stats = [
        {
          title: "Total Users",
          value: totalUsers.toLocaleString(),
          change: `${userChange > 0 ? "+" : ""}${userChange}%`,
          color: userChange >= 0 ? "green" : "red",
        },
        {
          title: "Revenue",
          value: `$${totalRevenue.toLocaleString()}`,
          change: `${revenueChange > 0 ? "+" : ""}${revenueChange}%`,
          color: revenueChange >= 0 ? "green" : "red",
        },
        {
          title: "Products",
          value: totalProducts.toLocaleString(),
          change: `${productChange > 0 ? "+" : ""}${productChange}%`,
          color: productChange >= 0 ? "green" : "red",
        },
        {
          title: "Inventory Value",
          value: `$${(totalRevenue * 0.8).toLocaleString()}`, // Mock calculation
          change: "+8%",
          color: "blue",
        },
      ];

      res.json({
        success: true,
        stats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching dashboard statistics",
      });
    }
  },

  // Get recent activities
  getRecentActivities: async (req, res) => {
    try {
      // Get recent users
      const recentUsers = await UserEcom.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("name email createdAt");

      // Get recent products
      const recentProducts = await Product.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("name category new_price old_price createdAt");

      // Get recently updated products (as a substitute for orders/activities)
      const updatedProducts = await Product.find()
        .sort({ updatedAt: -1 })
        .limit(3)
        .select("name category new_price updatedAt");

      // Format activities with timestamp validation
      const activities = [
        ...recentUsers.map((user) => ({
          type: "user_registered",
          message: `New user registered: ${user.name}`,
          timestamp: user.createdAt || new Date(), // Fallback to current date if undefined
          user: user.name,
        })),
        ...recentProducts.map((product) => ({
          type: "product_added",
          message: `New product added: ${product.name} ($${product.new_price})`,
          timestamp: product.createdAt || new Date(), // Fallback to current date if undefined
          category: product.category,
        })),
        ...updatedProducts.map((product) => ({
          type: "product_updated",
          message: `Product updated: ${product.name}`,
          timestamp: product.updatedAt || new Date(), // Fallback to current date if undefined
          category: product.category,
        })),
      ]
        .filter((activity) => activity.timestamp) // Remove activities with no timestamp
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10); // Get top 10 most recent

      // Format for frontend with safe timestamp handling
      const formattedActivities = activities.map((activity, index) => {
        const timestamp = activity.timestamp || new Date();
        return {
          id: activity.type + "_" + timestamp.getTime() + "_" + index,
          title: activity.message,
          time: formatTimeAgo(timestamp),
          type: activity.type,
          icon: getActivityIcon(activity.type),
        };
      });

      res.json({
        success: true,
        activities: formattedActivities,
      });
    } catch (error) {
      console.error("Recent activities error:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching recent activities",
      });
    }
  },

  // Get chart data for analytics
  getChartData: async (req, res) => {
    try {
      const { period = "7d" } = req.query; // 7d, 30d, 90d

      // Calculate date range based on period
      const endDate = new Date();
      const startDate = new Date();

      switch (period) {
        case "7d":
          startDate.setDate(startDate.getDate() - 7);
          break;
        case "30d":
          startDate.setDate(startDate.getDate() - 30);
          break;
        case "90d":
          startDate.setDate(startDate.getDate() - 90);
          break;
        default:
          startDate.setDate(startDate.getDate() - 7);
      }

      // Get user registration data
      const userData = await UserEcom.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            users: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      // Get product addition data
      const productData = await Product.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            products: { $sum: 1 },
            totalValue: { $sum: "$new_price" },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      res.json({
        success: true,
        period,
        userData,
        productData,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });
    } catch (error) {
      console.error("Chart data error:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching chart data",
      });
    }
  },

  // Get complete dashboard data (all in one)
  getDashboardData: async (req, res) => {
    try {
      const [statsResponse, activitiesResponse, chartResponse] =
        await Promise.allSettled([
          dashboardController.getDashboardStats(req, res),
          dashboardController.getRecentActivities(req, res),
          dashboardController.getChartData(req, res),
        ]);

      res.json({
        success: true,
        data: {
          stats:
            statsResponse.status === "fulfilled"
              ? statsResponse.value.stats
              : [],
          activities:
            activitiesResponse.status === "fulfilled"
              ? activitiesResponse.value.activities
              : [],
          chartData:
            chartResponse.status === "fulfilled" ? chartResponse.value : {},
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Dashboard data error:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching dashboard data",
      });
    }
  },

  // Additional endpoint: Get product categories breakdown
  getCategoryStats: async (req, res) => {
    try {
      const categoryStats = await Product.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            totalValue: { $sum: "$new_price" },
            avgPrice: { $avg: "$new_price" },
          },
        },
        { $sort: { count: -1 } },
      ]);

      res.json({
        success: true,
        categoryStats,
      });
    } catch (error) {
      console.error("Category stats error:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching category statistics",
      });
    }
  },
};

// Helper functions
async function calculatePercentageChange(model, type) {
  const now = new Date();
  const lastMonth = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    now.getDate()
  );

  try {
    let currentCount, previousCount;

    switch (type) {
      case "users":
        currentCount = await UserEcom.countDocuments({
          createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) },
        });
        previousCount = await UserEcom.countDocuments({
          createdAt: {
            $gte: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1),
            $lt: new Date(now.getFullYear(), now.getMonth(), 1),
          },
        });
        break;

      case "revenue":
        const currentRevenue = await Product.aggregate([
          {
            $match: {
              createdAt: {
                $gte: new Date(now.getFullYear(), now.getMonth(), 1),
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$new_price" } } },
        ]);
        const previousRevenue = await Product.aggregate([
          {
            $match: {
              createdAt: {
                $gte: new Date(
                  lastMonth.getFullYear(),
                  lastMonth.getMonth(),
                  1
                ),
                $lt: new Date(now.getFullYear(), now.getMonth(), 1),
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$new_price" } } },
        ]);

        currentCount = currentRevenue[0]?.total || 0;
        previousCount = previousRevenue[0]?.total || 0;
        break;

      case "products":
        currentCount = await Product.countDocuments({
          createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) },
        });
        previousCount = await Product.countDocuments({
          createdAt: {
            $gte: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1),
            $lt: new Date(now.getFullYear(), now.getMonth(), 1),
          },
        });
        break;

      default:
        return 5; // Default mock value
    }

    if (previousCount === 0) return currentCount > 0 ? 100 : 0;

    return Math.round(((currentCount - previousCount) / previousCount) * 100);
  } catch (error) {
    console.error("Error calculating percentage change:", error);
    return 0;
  }
}

function formatTimeAgo(timestamp) {
  // Validate timestamp
  if (
    !timestamp ||
    !(timestamp instanceof Date) ||
    isNaN(timestamp.getTime())
  ) {
    return "Recently";
  }

  const now = new Date();
  const diffInSeconds = Math.floor((now - timestamp) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600)
    return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  return `${Math.floor(diffInSeconds / 86400)} days ago`;
}
function getActivityIcon(type) {
  const icons = {
    user_registered: "👤",
    product_added: "📦",
    product_updated: "✏️",
    price_changed: "💰",
  };
  return icons[type] || "📝";
}

module.exports = dashboardController;
