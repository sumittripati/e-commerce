import { Router } from "express";

import { createUserController, getUserController } from "../controller/user.controller";
import { validateCreateUser } from "../validation/user.validation";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { rateLimitMiddleware } from "../../middlewares/rate-limit.middleware";


const router = Router();

router.get("/", authenticate, authorize("admin"), getUserController);
router.post("/", rateLimitMiddleware, validateCreateUser, createUserController);

export default router;
