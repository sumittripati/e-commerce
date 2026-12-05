import { Router } from "express";
const router = Router()
import {createProductController, DeleteProductController, getProductController, getSingleProductController, patchProductController, searchProductsController}
from "../controller/product.controller";
import { validateCreateProduct, validatePatchProduct } from "../validation/validation";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";

router.get('/', getProductController)
router.get('/search', searchProductsController)
router.get('/:id', getSingleProductController)
router.post('/', authenticate, authorize("admin"), validateCreateProduct, createProductController)

router.patch('/:id', authenticate, authorize("admin"), validatePatchProduct, patchProductController)
router.delete('/:id', authenticate, authorize("admin"), DeleteProductController)


export default router
