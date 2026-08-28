import { Router } from "express";
import { getJobEmail, getJobEmails } from "../controllers/jobscontroller.js";
import { requireLogin } from "../middleware/authmiddleware.js";

const router = Router();

router.get("/emails", requireLogin, getJobEmails);
router.get("/emails/:messageId", requireLogin, getJobEmail);

export default router;
