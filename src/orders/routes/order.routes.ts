import { Router } from "express";
import {getOrderByIdController, createOrderController} from "../controller/order.controller";

import {validateCreateOrder} from "../validation/validation";
import { previewOrderController } from "../controller/order-preview.controller";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";

const router = Router();

router.get("/", getOrderByIdController);
router.post("/", validateCreateOrder, createOrderController);

router.post("/preview", previewOrderController);

// Existing router and controller...

router.post("/", authenticate, authorize("customer", "admin"), createOrderController);

router.get("/:id", authenticate, authorize("customer", "admin"), getOrderByIdController);

export default router;


