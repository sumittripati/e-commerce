import { Router } from "express";
import { getSingleProductRepo } from "../repositories/product.repository";
import { parseId } from "../validation/validation";

const router = Router();

router.get("/:id", async (req, res) => {
  const productId = parseId(req.params.id);
  if (!productId) return res.status(400).json({ message: "Invalid product ID" });

  const product = await getSingleProductRepo(productId);
  if (!product) return res.status(404).json({ message: "Product not found" });

  return res.json({
    id: product.id,
    name: product.name,
    price: product.price,
    stock: product.stock,
  });
});

export default router;
