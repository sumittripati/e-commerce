import { Router } from "express";
import { getOrderByIdController, createOrderController } from "../controller/order.controller";
import { validateCreateOrder } from "../validation/validation";
import { previewOrderController } from "../controller/order-preview.controller";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { waitForOrderStatus } from "../controller/order-tracking.controller";
import { streamOrderStatus } from "../controller/order-sse.controller";
import { changeOrderStatus } from "../controller/order-status.controller";
import { parseId } from "../../product/validation/validation";
import { AppError } from "../../utils/AppError";

const router = Router();
router.param("id", (_req, _res, next, id) => {
  next(parseId(id) ? undefined : new AppError("Invalid order ID", 400));
});
router.post("/", authenticate, validateCreateOrder, createOrderController);
router.post("/preview", previewOrderController);
router.get("/:id", authenticate, getOrderByIdController);
router.get("/:id/wait", authenticate, waitForOrderStatus);
router.get("/:id/events", authenticate, streamOrderStatus);
router.patch("/:id/status", authenticate, authorize("admin"), changeOrderStatus);

export default router;
