import { Router, type IRouter } from "express";
import healthRouter from "./health";
import whatsappRouter from "./whatsapp";
import dashboardRouter from "./dashboard";
import zapiRouter from "./zapi";

const router: IRouter = Router();

router.use(healthRouter);
router.use(whatsappRouter);
router.use(dashboardRouter);
router.use(zapiRouter);

export default router;
