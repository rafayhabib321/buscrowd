const routeRoutes = require("./routes/routeRoutes");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const stopRoutes = require("./routes/stopRoutes");
const updateRoutes = require("./routes/updateRoutes");
const adminRoutes = require("./routes/adminRoutes");
const routeRoutes = require("./routes/routeRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/admin", adminRoutes);
app.use("/api/routes", routeRoutes);


// Stop routes
app.use("/api/stops", stopRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Conductor update routes
app.use("/api/updates", updateRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "BusCrowd backend is running!"
  });
});

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`BusCrowd server running on port ${PORT}`);
  });
};

startServer();
