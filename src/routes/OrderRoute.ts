// import route
import { Router } from "express";
import { createOrder, listOrders, getOrderById, cancelOrder, listAllOrders, changeStatus, ListUserOrder } from "../controllers/ordersController";
import authMiddleware from "../middlewares/authMiddleware";
import { adminMiddleware } from "../middlewares/adminMiddleware";
import { errorMiddleware } from "../middlewares/errorMiddleware";

const router:Router = Router();

router.post("/", [authMiddleware, errorMiddleware], createOrder);
router.get("/", [authMiddleware, errorMiddleware], listOrders);
router.get("/:id", [authMiddleware, errorMiddleware], getOrderById);
router.delete("/:id/cancel", [authMiddleware, errorMiddleware], cancelOrder);

// List All Order (Admin only)
router.get("/index", [authMiddleware, adminMiddleware, errorMiddleware], listAllOrders);
router.get("/user/:id", [authMiddleware, errorMiddleware], ListUserOrder);
router.put("/:id/status", [authMiddleware, adminMiddleware, errorMiddleware], changeStatus);
router.get("/:id", [authMiddleware, adminMiddleware, errorMiddleware], getOrderById);

export default router;
