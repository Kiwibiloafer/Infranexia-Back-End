const express = require("express");
const cors = require("cors");
const app = express();
const prisma = require("./prisma/prisma");
const port = process.env.BACKEND_PORT;

// Middleware global
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  const { method, url } = req;
  const body = req.body;
  const query = req.query;
  const payload = { ...(query || {}), ...(body || {}) };
  const hasPayload = payload && typeof payload === 'object' && Object.keys(payload).length > 0;
  console.log(`[REQ] ${method} ${url}` + (hasPayload ? ` ` : ``), hasPayload ? payload : ``);
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[RES] ${method} ${url} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// Test database connection
prisma.$connect()
  .then(() => {
    console.log("Successfully connected to database");
  })
  .catch((err) => {
    console.error("Error connecting to the database:", err);
});

//Import router modular
const LandingPageRoutes = require("./src/routes/landing.routes");
const OurSolutionRoutes = require("./src/routes/solution.routes.js");
const CoverageAreaRoutes = require("./src/routes/coverage.routes");
const ManagementRoutes = require("./src/routes/management.routes");
const ArticleRoutes = require("./src/routes/article.routes");
const ContactUsRoutes = require("./src/routes/contact.routes");
const BannerRoutes = require("./src/routes/banner.routes");

//Mount router
app.use("/", LandingPageRoutes);
app.use("/", OurSolutionRoutes);
app.use("/", CoverageAreaRoutes);
app.use("/", ManagementRoutes);
app.use("/", ArticleRoutes);
app.use("/", ContactUsRoutes);
app.use("/", BannerRoutes);






app.get('/test', (req, res) => {
	res.json({ message: "Server is running" });
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

// Error handler global (opsional)
app.use((err, req, res, next) => {
	console.error('Unhandled error:', { method: req.method, url: req.originalUrl, body: req.body, error: err });
	res.status(500).json({ error: 'Internal server error' });
});

//Graceful shutdown
process.on('SIGINT', async () => {
	await prisma.$disconnect();
	process.exit(0);
});

//Start server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});