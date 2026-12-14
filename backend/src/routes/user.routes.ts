import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getPostsByUsername } from "../controllers/post.controller";
import {
  followUser,
  getFollowers,
  getFollowing,
  unfollowUser,
} from "../controllers/follow.controller";
import {
  deleteMyAvatar,
  getUserProfile,
  searchUsers,
  updateMyAvatar,
  updateMyProfile,
} from "../controllers/user.controller";
import { handleImageUpload } from "../middleware/upload.middleware";

const router = Router();
router.use(requireAuth);
router.get("/search", searchUsers);
router.patch("/me", updateMyProfile);
router.put("/me/avatar", handleImageUpload, updateMyAvatar);
router.delete("/me/avatar", deleteMyAvatar);
router.get("/:username/posts", getPostsByUsername);
router.post("/:username/follow", followUser);
router.delete("/:username/follow", unfollowUser);
router.get("/:username/followers", getFollowers);
router.get("/:username/following", getFollowing);
router.get("/:username", getUserProfile);

export default router;
