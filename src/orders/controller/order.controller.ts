import type { Request, Response } from "express";
import * as orderService from "../services/order.service";
import { AppError } from "../../utils/AppError";
import type { CreateOrderInput } from "../types/order.type";
import { verifyProductDependency } from "../services/order-dependency.service";

export async function getOrderByIdController(req: Request, res: Response) {
  const user = req.authUser!;
  const order = await orderService.getOrderByIdService(
    String(req.params.id),
    user.role === "admin" ? null : user.id
  );
  if (!order) throw new AppError("Order not found", 404);

  return res.json({
    success: true,
    message: "Order fetched successfully",
    data: order,
  });
}

export async function createOrderController(req: Request, res: Response) {
  const data: CreateOrderInput = req.body;
  const user = req.authUser!;
  if (user.role !== "admin" && data.userId !== user.id) {
    throw new AppError("You can only create orders for your own account", 403);
  }

  await verifyProductDependency(data.items.map((item) => item.productId));
  const order = await orderService.createOrderService(data);

  return res.status(201).json({
    success: true,
    message: "Order created successfully",
    data: order,
    notificationQueued: true,
  });
}
