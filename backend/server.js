// ============================================================
// AIML Internal Examination Seat Allotment System — raw module
// ============================================================
// This module has no login of its own. In the full department app it is
// opened only for the authorized staff member / examination coordinator
// through the common login and role system.
// ============================================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const moduleRoutes = require("./routes/module");
const allocateRoutes = require("./routes/allocate");
const historyRoutes = require("./routes/history");
const attendanceRoutes = require("./routes/attendance");
const pdfRoutes = require("./routes/pdf");
const invigilatorRoutes = require("./features/invigilators/invigilator.routes");
const studentSeatRoutes = require("./features/student-seat/studentSeat.routes");

const app = express();
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(helmet({
  contentSecurityPolicy: false,
}));

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5000",
    credentials: true,
  })
);

app.use(express.static(path.join(__dirname, "../frontend/dist")));

app.use("/", moduleRoutes);
app.use("/", allocateRoutes);
app.use("/", historyRoutes);
app.use("/", attendanceRoutes);
app.use("/", pdfRoutes);
app.use("/", invigilatorRoutes);
app.use("/", studentSeatRoutes);

// Serve the module frontend for any unmatched route.
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

// Global error handler — never leak stack traces in production.
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  const isDev = process.env.NODE_ENV !== "production";
  res.status(err.status || 500).json({
    error: isDev ? err.message : "An internal server error occurred.",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
