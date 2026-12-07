# Structure guide

## Frontend
- `src/app`: Next.js App Router pages/layouts
- `src/components`: shared UI components (Header, Footer, ProductCard)
- `src/features`: feature-specific components and state
- `src/context`: shared React providers (cart/auth)
- `src/hooks`: reusable hooks
- `src/lib`: utilities and configuration
- `src/services`: API client functions

## Backend
- `src/config`: database and environment setup
- `src/controllers`: HTTP handlers
- `src/middleware`: auth, role checks, validation and error handling
- `src/models`: Mongoose schemas
- `src/routes`: Express routes
- `src/services`: business logic
- `src/validators`: request validation
- `src/utils`: helpers

Create additional modules as features are implemented. Validate all input and protect admin endpoints with authentication and role-based authorization.
