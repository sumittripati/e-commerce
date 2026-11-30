import { Router } from "express";
import { redisClient } from "../config/redis";

const router = Router();

router.post("/demo/cache", async (req, res) => {
    try {
        const { key, value } = req.body ?? {};

        if (
            typeof key !== "string" ||
            typeof value !== "string" ||
            key.length === 0
        ) {
            return res.status(400).json({
                message: "Invalid key or value"
            });
        }
        console.log("keyyyy",key)
        const redisKey = `shopflow:demo:${key}`;
        console.log("redis key", redisKey)

        await redisClient.set(redisKey, value, {
            EX: 60
        });

        return res.status(201).json({
            message: "Value cached",
            key: redisKey,
            ttlSeconds: 60
        });

    } catch (error) {
        return res.status(500).json({
            message: "Redis operation failed"
        });
    }
});

router.get("/demo/cache/:key", async (req, res) => {
    try {
        const key = req.params.key;

        const redisKey = `shopflow:demo:${key}`;

        const value = await redisClient.get(redisKey);

        if (value === null) {
            return res.status(404).json({
                cache: "MISS",
                message: "Key not found"
            });
        }

        const ttl = await redisClient.ttl(redisKey);

        return res.status(200).json({
            cache: "HIT",
            key: redisKey,
            value,
            ttl
        });

    } catch (error) {
        return res.status(500).json({
            message: "Redis operation failed"
        });
    }
});

router.delete("/demo/cache/:key", async (req, res) => {
    try {
        const key = req.params.key;

        const redisKey = `shopflow:demo:${key}`;

        const deleted = await redisClient.del(redisKey);

        return res.status(200).json({
            deleted: deleted > 0
        });

    } catch (error) {
        return res.status(500).json({
            message: "Redis operation failed"
        });
    }
});

export default router;