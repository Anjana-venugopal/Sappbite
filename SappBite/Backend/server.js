
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");

const app = express();

app.set("trust proxy", 1);

app.use(helmet());

app.use(cors({
  origin: [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL
  ],
  credentials: true
}));

app.use(express.json());

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100
}));

app.get("/", (req, res) => {
  res.send("Welcome to SappBite API!");
});

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`SappBite Backend running on port ${PORT}`);
  });
};

startServer();
