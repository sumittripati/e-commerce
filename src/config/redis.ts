// import "dotenv/config";
// import { createClient } from "redis";

// export const redisClient = createClient({
//     url: process.env.REDIS_URL,

//     disableOfflineQueue: true,

//     socket: {
//         connectTimeout: 5000,

//         reconnectStrategy: (retries) => {
//             if (retries > 5) {
//                 return new Error("Redis reconnect limit exceeded");
//             }

//             return Math.min(retries * 100, 2000);
//         }
//     }
// });

// redisClient.on("error", (error) => {
//     console.error("Redis error:", error.message);
// });

// redisClient.on("ready", () => {
//     console.log("Redis ready");
// });

// redisClient.on("reconnecting", () => {
//     console.log("Redis reconnecting...");
// });

// export async function connectRedis() {
//     try {
//         if (!redisClient.isOpen) {
//             await redisClient.connect();
//         }
//     } catch (error) {
//         console.error("Redis connection failed:", error);
//         throw error;
//     }
// }



import "dotenv/config";
import { createClient } from "redis";

export const redisClient = createClient({
    url: process.env.REDIS_URL,

    // Redis unavailable ho toh commands queue mein wait na karein
    disableOfflineQueue: true,

    socket: {
        connectTimeout: 5000,

        reconnectStrategy: (retries) => {
            // Retry delay maximum 5 seconds rakho
            const delay = Math.min(
                250 * Math.pow(2, retries),
                5000
            );

            console.log(
                `Redis reconnect attempt: ${retries + 1}`
            );

            // Keep retrying automatically
            return delay;
        }
    }
});

// Redis errors
redisClient.on("error", (error) => {
    console.error("Redis error:", error.message);
});

// Redis successfully connected and ready
redisClient.on("ready", () => {
    console.log("Redis ready");
});

// Redis reconnecting
redisClient.on("reconnecting", () => {
    console.log("Redis reconnecting...");
});

// Redis connection
export async function connectRedis(): Promise<boolean> {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
        }

        return redisClient.isReady;

    } catch (error) {
        console.error("Redis connection failed:", error);

        return false;
    }
}
export async function closeRedis(): Promise<void> {
    try {
        if (redisClient.isReady) {
            await redisClient.quit();
            console.log("Redis connection closed");
        } else if (redisClient.isOpen) {
            redisClient.destroy();
            console.log("Redis connection destroyed");
        }
    } catch (error) {
        console.error("Redis shutdown error:", error);
    }
}
