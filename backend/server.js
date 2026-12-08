
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const stopRoutes = require("./routes/stopRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Stop routes
app.use("/api/stops", stopRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "BusCrowd backend is running!"
  });
});

// Connect database before starting server
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`BusCrowd server running on port ${PORT}`);
  });
};

startServer();
