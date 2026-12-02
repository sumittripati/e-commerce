import { Router } from "express";
import {getOrderByIdController, createOrderController} from "../controller/order.controller";

import {validateCreateOrder} from "../validation/validation";
import { previewOrderController } from "../controller/order-preview.controller";

const router = Router();

router.get("/", getOrderByIdController);
router.post("/", validateCreateOrder, createOrderController);

router.post("/preview", previewOrderController);
export default router;


