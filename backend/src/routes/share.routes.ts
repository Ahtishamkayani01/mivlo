import { Router } from "express";
import { deleteShare, getInbox, getSent } from "../controllers/share.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
router.use(requireAuth);

router.get("/inbox", getInbox);
router.get("/sent", getSent);
router.delete("/:id", deleteShare);

export default router;