import { Router } from "express";
import { googleCallback, googleCallbackSuccess, googleLogin } from "../controllers/authcontroller.js";

const router = Router();

router.get("/google", googleLogin);
router.get("/google/callback", googleCallback, googleCallbackSuccess);

export default router;
