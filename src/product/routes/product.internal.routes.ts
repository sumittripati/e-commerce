import { Router } from "express";
import { getSingleProductRepo } from "../repositories/product.repository";


const router = Router();

router.get("/:id", async (req, res, next) => {

    try {
        const productId = req.params.id;

        if (!/^[1-9]\d*$/.test(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const product = await getSingleProductRepo(productId);
        console.log("product", product)
        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json({
            id: String(product.id),
            name: product.name,
            price: String(product.price),
            stock: product.stock
        });

    } catch (error) {
        next(error);
    }
});

export default router;