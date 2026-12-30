import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import productRoutes from "./routes/product.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import wishlistRoutes from "./routes/wishlist.routes.js";
import addressRoutes from "./routes/address.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import adminCmsRoutes from "./routes/adminCms.routes.js";
import orderRoutes from "./routes/order.routes.js";
import checkoutRoutes from "./routes/checkout.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import publicRoutes from "./routes/public.routes.js";

import { attachRequestId, sanitizeInputs } from "./middleware/requestContext.middleware.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

const app = express();
app.set("trust proxy", 1);

const envOrigins = (process.env.CORS_ALLOWED_ORIGINS || process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

const defaultOrigins = [
  "https://hunarloom.cv",
  "https://www.hunarloom.cv",
  "https://diy-craft-store.vercel.app",
  "http://localhost:3000",
];

const allowedOrigins = Array.from(
  new Set(
    process.env.NODE_ENV === "production"
      ? ["https://hunarloom.cv", "https://www.hunarloom.cv", ...envOrigins]
      : [...defaultOrigins, ...envOrigins]
  )
);

app.use(attachRequestId);
app.use(helmet());
app.use((req,res,next)=>{
  if(["GET","HEAD","OPTIONS"].includes(req.method)||/^\/api(?:\/v1)?\/payments\/razorpay\/webhook$/.test(req.path))return next();
  const origin=req.get("Origin");
  if ((origin&&!allowedOrigins.includes(origin)) ||
      (req.headers.cookie&&!origin&&req.get("Sec-Fetch-Site")!=="same-origin"&&!req.is("application/json"))) {
    return res.status(403).json({success:false,message:"Request origin rejected"});
  }
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      console.error("Blocked CORS origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-Guest-Token",
      "X-Idempotency-Key",
      "X-Request-Id",
    ],
  })
);

app.use(
  express.json({
    limit: "4mb",
    verify: (req, _res, buf) => {
      if (req.originalUrl.includes("/payments/razorpay/webhook")) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(sanitizeInputs);
app.use(morgan("dev"));

function mountApi(prefix) {
  app.use(`${prefix}/health`, healthRoutes);
  app.use(`${prefix}/healthz`, healthRoutes);
  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/categories`, categoryRoutes);
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/cart`, cartRoutes);
  app.use(`${prefix}/wishlist`, wishlistRoutes);
  app.use(`${prefix}/addresses`, addressRoutes);
  app.use(`${prefix}/reviews`, reviewRoutes);
  app.use(`${prefix}/admin`, (_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  app.use(`${prefix}/admin`, adminRoutes);
  app.use(`${prefix}/admin`, adminCmsRoutes);
  app.use(`${prefix}/orders`, orderRoutes);
  app.use(`${prefix}/checkout`, checkoutRoutes);
  app.use(`${prefix}/payments`, paymentRoutes);
  app.use(`${prefix}`, publicRoutes);
}

// Mount both /api (existing clients) and /api/v1 (PRD Section 0.6)
mountApi("/api");
mountApi("/api/v1");

app.use(notFound);
app.use(errorHandler);

export default app;
