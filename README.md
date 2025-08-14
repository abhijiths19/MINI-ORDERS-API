# Mini Orders API

A NestJS REST API for managing orders and products with authentication, RBAC, idempotency, and more.

## Features

- **Authentication**: JWT-based auth with access/refresh token rotation
- **Authorization**: Role-based access control (RBAC) with ADMIN and CUSTOMER roles
- **Products**: CRUD operations with pagination and search
- **Orders**: Create orders with stock validation, idempotency support, and status management
- **Security**: Helmet, rate limiting, input validation
- **Logging**: Pino logger with request ID correlation
- **Testing**: Jest unit tests and Supertest E2E tests
- **Documentation**: Swagger/OpenAPI at `/docs`
- **Containerization**: Docker and Docker Compose support
- **CI/CD**: GitHub Actions workflow

## Tech Stack

- Node.js 18+
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT for authentication
- Bcrypt for password hashing
- Class-validator for input validation
- Helmet for security
- Nest Throttler for rate limiting
- Pino for logging
- Jest & Supertest for testing
- ESLint & Prettier for code quality
- Husky for git hooks

## Prerequisites

- Node.js 18+
- Docker & Docker Compose (for containerized setup)
- PostgreSQL (if running without Docker)

## Quick Start

### Using Docker (Recommended)

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd mini-orders-api
   ```

2. Start the services:
   ```bash
   docker-compose up -d
   ```

3. Run database migrations:
   ```bash
   npm run migrate
   ```

4. Seed the database:
   ```bash
   npm run seed
   ```

5. The API will be available at `http://localhost:3000`
   - Swagger documentation: `http://localhost:3000/docs`

### Local Development

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd mini-orders-api
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Update .env with your configuration
   ```

4. Generate Prisma client:
   ```bash
   npm run prisma:generate
   ```

5. Run database migrations:
   ```bash
   npm run migrate
   ```

6. Seed the database:
   ```bash
   npm run seed
   ```

7. Start the development server:
   ```bash
   npm run start:dev
   ```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mini_orders?schema=public"

# JWT
JWT_ACCESS_SECRET="mini_orders_access_secret_key"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="mini_orders_refresh_secret_key"
JWT_REFRESH_EXPIRES_IN="7d"

# Application
PORT=3000
```

## API Endpoints

### Authentication

- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login and get access/refresh tokens
- `POST /auth/refresh` - Refresh access token
- `POST /auth/me` - Get user profile (requires authentication)

### Products

- `POST /products` - Create a product (admin only)
- `GET /products` - List products with pagination and search
- `GET /products/:id` - Get a product by ID
- `PATCH /products/:id` - Update a product (admin only)
- `DELETE /products/:id` - Delete a product (admin only)

### Orders

- `POST /orders` - Create an order (requires authentication)
- `GET /orders` - List orders (customers see their own, admins see all)
- `GET /orders/:id` - Get an order by ID
- `PATCH /orders/:id/status` - Update order status (admin only)

### Health

- `GET /health` - Health check endpoint

## Auth Flow

1. Register a new user or use the seeded admin account:
   - Email: `admin@example.com`
   - Password: `Admin123!`

2. Login to get access and refresh tokens:
   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@example.com","password":"Admin123!"}'
   ```

3. Use the access token in the Authorization header for protected endpoints:
   ```bash
   curl -X GET http://localhost:3000/products \
     -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
   ```

4. Refresh the access token when it expires:
   ```bash
   curl -X POST http://localhost:3000/auth/refresh \
     -H "Content-Type: application/json" \
     -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
   ```

## RBAC (Role-Based Access Control)

- **CUSTOMER**: Can create orders, view their own orders, and view products
- **ADMIN**: Has all customer permissions plus can manage products and update order statuses

Roles are assigned during registration (default: CUSTOMER) and can be changed in the database.

## Idempotency

To prevent duplicate order creation, include an `Idempotency-Key` header in your requests:

```bash
curl -X POST http://localhost:3000/orders \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Idempotency-Key: unique-request-key" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"PRODUCT_ID","qty":2}]}'
```

Requests with the same key from the same user within 5 seconds will be rejected as duplicates.

## Scripts

- `npm run build` - Build the application
- `npm run start` - Start the application
- `npm run start:dev` - Start the application in development mode
- `npm run start:prod` - Start the application in production mode
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run test` - Run unit tests
- `npm run test:e2e` - Run E2E tests
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed the database
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:studio` - Open Prisma Studio

## Testing

Run unit tests:
```bash
npm run test
```

Run E2E tests:
```bash
npm run test:e2e
```

## Docker

Build and run with Docker:
```bash
docker-compose up -d
```

## CI/CD

The project includes a GitHub Actions workflow that runs on push and pull requests to the main branch. It:
- Sets up Node.js 20
- Caches npm dependencies
- Runs linting
- Runs unit tests
- Runs E2E tests with a PostgreSQL service

## License

MIT