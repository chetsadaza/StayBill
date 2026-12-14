const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

// Load env vars
dotenv.config();

// Connect to database & seed default admin when DB has no users
connectDB().then(async () => {
  try {
    const User = require('./src/models/User');
    const count = await User.countDocuments();
    if (count === 0) {
      const seedEmail = process.env.DEFAULT_ADMIN_EMAIL;
      const seedPassword = process.env.DEFAULT_ADMIN_PASSWORD;
      const seedName = process.env.DEFAULT_ADMIN_NAME || 'ผู้ดูแลระบบ';

      if (seedEmail && seedPassword) {
        await User.create({
          name: seedName,
          email: seedEmail,
          password: seedPassword,
          role: 'admin',
          isActive: true
        });
        console.log(`🌱 Default admin account seeded successfully (${seedEmail})`);
      } else if (process.env.NODE_ENV !== 'production') {
        await User.create({
          name: seedName,
          email: 'admin@staybill.local',
          password: 'ChangeMe123!',
          role: 'admin',
          isActive: true
        });
        console.log('🌱 Dev admin account seeded (admin@staybill.local). Set DEFAULT_ADMIN_EMAIL & DEFAULT_ADMIN_PASSWORD in .env.');
      } else {
        console.warn('⚠️ No admin users found. Set DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD in .env to seed an admin.');
      }
    }
  } catch (err) {
    console.error('❌ Failed to check/seed default admin:', err.message);
  }
});

const app = express();

// Body parser
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

// Enable CORS with configured origins
const allowedOrigins = new Set(
  [
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : []),
    process.env.APP_BASE_URL,
    ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : [])
  ]
    .map(origin => (origin || '').trim().replace(/\/$/, ''))
    .filter(Boolean)
);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without Origin header (e.g., LINE webhooks, server-to-server, curl)
    if (!origin || allowedOrigins.size === 0 || allowedOrigins.has(origin.replace(/\/$/, ''))) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Serve static files
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Mount routers
app.use('/api/public', require('./src/routes/public'));
app.use('/api/rooms', require('./src/routes/rooms'));
app.use('/api/tenants', require('./src/routes/tenants'));
app.use('/api/bills', require('./src/routes/bills'));
app.use('/api/reports', require('./src/routes/reports'));
app.use('/api/settings', require('./src/routes/settings'));
app.use('/api/line', require('./src/routes/line'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/auth', require('./src/routes/auth'));

// Root path handler
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to StayBill API' });
});

// Error handler middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`❌ Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
