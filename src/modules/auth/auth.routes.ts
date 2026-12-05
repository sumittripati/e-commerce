import { Router } from "express";

import { loginUser } from "./auth.service";

const router = Router();

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 255 ||
      password.length === 0 ||
      Buffer.byteLength(password) > 72
    ) {
      res.status(400).json({
        message: "Invalid credentials format",
      });
      return;
    }

    const token = await loginUser(
      email.trim(),
      password
    );

    if (!token) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    res.status(200).json({
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: 900,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
