import { Router } from "express";
import { getCurrentUser, logout } from "../controllers/authcontroller.js";

const router = Router();

router.get("/me", getCurrentUser);
router.post("/logout", logout);

export default router;
