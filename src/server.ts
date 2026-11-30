import dotenv from 'dotenv'
dotenv.config()
import app from './app'
import pool from './config/db';
import { connectRedis, redisClient } from './config/redis';

const PORT = process.env.PORT || 5001;

async function startServer() {
    try {
        await connectRedis();

        app.listen(PORT, () => {
            console.log(`Redis Server running`);
        });

    } catch (error) {
        console.log("Redis Server startup failed:", error);
        process.exit(1);
    }
}

startServer();

const server = app.listen(PORT, ()=>{
  console.log(
    `ShopFlow ${process.env.INSTANCE_ID ?? "default"} ` +
    `running on port ${PORT}, PID ${process.pid}`
  );
  // console.log(`server is running on ${PORT}`)
})


let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`Received ${signal}. Shutting down...`);

  server.close(async (error) => {
    if (error) {
      console.error("HTTP shutdown error:", error);
    }

    try {
      await pool.end();
      process.exitCode = error ? 1 : 0;
    } catch (poolError) {
      console.error("Pool shutdown error:", poolError);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
