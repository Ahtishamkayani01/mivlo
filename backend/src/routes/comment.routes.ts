import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  deleteComment,
  updateComment,
} from "../controllers/comment.controller";

const router = Router();
router.use(requireAuth);
router.patch("/:id", updateComment);
router.delete("/:id", deleteComment);

export default router;
