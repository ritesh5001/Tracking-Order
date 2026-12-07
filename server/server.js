const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const compression = require("compression");
const path = require("path");
const rateLimit = require("express-rate-limit");
const dotenv = require("dotenv");
const authRoutes = require("./routes/authRoutes");

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const adminRoutes = require("./routes/adminRoutes");
const shipmentRoutes = require("./routes/shipmentRoutes");

const app = express();

// If requests come through a proxy (common in production and sometimes in dev),
// enable trust proxy so middleware like express-rate-limit can read client IPs safely.
app.set('trust proxy', 1);

// ✅ Middleware
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
}));
app.use(compression());
app.use(express.json());

// Basic rate limits (tweak as needed)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 1000 });
app.use('/api/auth', authLimiter);
app.use('/api/', apiLimiter);

// Simple request logger for debugging (prints every incoming request)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

// ✅ MongoDB connection, shared by all requests. A failed attempt is cleared so the
// next request retries (a serverless instance would otherwise stay broken).
let dbPromise = null;
let dbError = null;
const connectDB = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!dbPromise) {
    dbPromise = Promise.resolve()
      .then(() => {
        if (!process.env.MONGO_URI) {
          throw Object.assign(new Error("MONGO_URI is not set"), { name: "MissingMongoUri" });
        }
        return mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
      })
      .then(() => {
        dbError = null;
        console.log("✅ MongoDB Connected Successfully");
      })
      .catch((err) => {
        dbError = err.name;
        console.error("❌ MongoDB Connection Failed:", err.name, err.message);
        throw err;
      })
      .finally(() => {
        dbPromise = null;
      });
  }
  return dbPromise;
};
connectDB().catch(() => {});

// Health endpoint for uptime checks. `dbError` is only the error type, never the address.
app.get('/api/health', async (req, res) => {
  await connectDB().catch(() => {});
  const connected = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    db: connected ? 'connected' : 'disconnected',
    ...(connected ? {} : { dbError }),
    time: new Date().toISOString(),
  });
});

// Everything else under /api needs the database
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
  } catch {
    return res.status(503).json({ message: "Database unavailable. Please try again shortly." });
  }
  next();
});

// ✅ Routes
app.use("/api/admin", adminRoutes);
app.use("/api/shipment", shipmentRoutes);
app.use("/api/auth", authRoutes);

app.get("/ping", (req, res) => {
  res.status(200).json({ message: "✅ Server is alive!" });
});

// ✅ Serve the React app (created by `npm run build`)
const CLIENT_BUILD = path.join(__dirname, '..', 'build');
app.use(express.static(CLIENT_BUILD));

// SPA fallback: any GET outside /api/ returns index.html so client-side routes work.
// (Express 5 no longer supports '*' string patterns, hence the regex.)
app.get(/^\/(?!api\/).*/, (req, res) => {
  res.sendFile(path.join(CLIENT_BUILD, 'index.html'));
});

// Catch-all 404 handler (JSON)
app.use((req, res) => res.status(404).json({ error: 'Not Found', path: req.originalUrl }));

// ✅ Server Listen (skipped when imported as a function, e.g. on Vercel)
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

module.exports = app;
