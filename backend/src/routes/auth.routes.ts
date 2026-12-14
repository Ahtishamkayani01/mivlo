import { Router } from "express";
import { checkUsername, getMe, login, signup } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.post("/signup", signup);

router.post("/login", login);

router.get("/check-username", checkUsername);

router.get("/me", requireAuth, getMe);

export default router;
