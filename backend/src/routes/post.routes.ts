import { Router } from "express";
import {
  getPostLikes,
  likePost,
  unlikePost,
} from "../controllers/like.controller";
import {
  createPost,
  deletePost,
  getPostById,
  updatePost,
} from "../controllers/post.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { handleMediaUpload } from "../middleware/upload.middleware";
import { createComment, getPostComments } from "../controllers/comment.controller";
import { sharePost } from "../controllers/share.controller";

const router = Router();
router.use(requireAuth);

router.post("/", handleMediaUpload, createPost);
router.get("/:id", getPostById);
router.patch("/:id", updatePost);
router.delete("/:id", deletePost);

//Like post
router.post("/:id/like", likePost);
router.delete("/:id/like", unlikePost);
router.get("/:id/likes", getPostLikes);

// Comments
router.post("/:id/comments", createComment);
router.get("/:id/comments", getPostComments);

// Share
router.post("/:id/share", sharePost);

export default router;
