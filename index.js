const express = require("express");
const cors = require("cors");
const app = express();
const prisma = require("./prisma/prisma");
const port = process.env.BACKEND_PORT;

// Middleware global
app.use(cors());
app.use(express.json());

// Test database connection
prisma.$connect()
  .then(() => {
    console.log("Successfully connected to database");
  })
  .catch((err) => {
    console.error("Error connecting to the database:", err);
});

// Import router modular
const LandingPageRoutes = require("./src/api/routes/landing.routes");
// const OurSolutionRoutes = require("./src/api/routes/our-solution.routes");
// const CoverageAreaRoutes = require("./src/api/routes/coverage-area.routes");
// const AboutUsRoutes = require("./src/api/routes/about-us.routes");
// const NewsRoutes = require("./src/api/routes/news.routes");
// const ContactUsRoutes = require("./src/api/routes/contact-us.routes");

// Mount router
// app.use("/api/landing-page", LandingPageRoutes);
// app.use("/api/our-solution", OurSolutionRoutes);
// app.use("/api/coverage-area", CoverageAreaRoutes);
// app.use("/api/about-us", AboutUsRoutes);
// app.use("/api/news", NewsRoutes);
// app.use("/api/contact-us", ContactUsRoutes);






app.get('/test', (req, res) => {
	res.json({ message: "Server is running" });
});

// Error handler global (opsional)
app.use((err, req, res, next) => {
	console.error('Unhandled error:', err);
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