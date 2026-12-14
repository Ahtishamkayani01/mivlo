import { Router } from "express";
import { getFeed } from "../controllers/feed.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
router.use(requireAuth);

router.get("/", getFeed);

export default router;
