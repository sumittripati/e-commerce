# ShopFlow backend

## Run the stack locally

Use Node.js 24 for host development. For the full stack, start Docker Desktop in Linux-container mode, create `.env` from `.env.example`, and set a random JWT secret. The following commands are for PowerShell.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
# Put the generated value in JWT_SECRET in .env.
docker compose config --quiet
docker compose up --build -d
docker compose ps -a
Invoke-RestMethod http://127.0.0.1:8080/health/ready
```

Compose uses the credentials in `.env` when initializing new volumes. For existing PostgreSQL and RabbitMQ volumes, make sure their existing users and passwords match the Compose settings. The RabbitMQ user for Compose is `shopflow`. For host processes, URL-encode any reserved characters in the credentials in `RABBITMQ_URL`.

Nginx is available at `http://127.0.0.1:8080`. Its upstreams preserve the API paths. The product service handles `/api/products`. The main API handles auth, users, orders, and Socket.IO. Both services share the primary PostgreSQL database so orders and stock changes can commit together. RabbitMQ management is available on local port 15672.

If another RabbitMQ instance already uses ports 5672 and 15672, set `RABBITMQ_PORT=5673` and `RABBITMQ_MANAGEMENT_PORT=15673` in `.env`. The containers will continue to use port 5672 on the Compose network.

The `migrate` service applies SQL migrations before the Node services start. Its successful terminal state is `Exited (0)`. View logs with `docker compose logs migrate backend product-service notification-worker nginx`. The Compose stack binds published ports to localhost and is configured for local development.

## Accounts, orders, and notifications

- Register a customer with `POST /api/users` and a JSON body containing `name`, `email`, and `password`. Existing records created without a password remain readable by an admin. They require a password hash before they can sign in.
- Sign in with `POST /api/auth/login` and send the access token as `Authorization: Bearer <token>`. Product writes, user listing, and order status updates require an administrator. To create the first admin locally, register the account, set its `role` to `admin` in the project's database, and sign in again.
- Customers create orders for their own user ID and can read and track their own orders. An admin can create and read orders for other users. Cancellation restores stock for the items on the order.
- `notificationQueued: true` means the order and its pending event were committed together in PostgreSQL. The worker confirms publication to RabbitMQ, processes deliveries, and retries simulated failures before sending them to the dead-letter queue. The current notification provider is a log-only simulation.

## Run Node directly

After installing dependencies with `pnpm install --frozen-lockfile`, set the host connection values in `.env` and run `pnpm db:migrate`. Start the API, product service, and worker in separate terminals with `pnpm dev`, `pnpm dev:product`, and `pnpm worker:notifications`. The API defaults to port 5001 and the product service to port 6001. Set `PRODUCT_COMMUNICATION=http` to use the product service for order previews.

Run `pnpm typecheck` or `pnpm build` to validate the code. After building, use `pnpm start`, `pnpm start:product`, and `pnpm start:worker` for the compiled entry points.
