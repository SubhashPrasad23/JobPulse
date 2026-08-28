import { Router } from "express";
import { getRawGmailMessageById, getRawGmailMessages } from "../controllers/rawgmailcontroller.js";
import { requireLogin } from "../middleware/authmiddleware.js";

const router = Router();

router.get("/messages", requireLogin, getRawGmailMessages);
router.get("/messages/:messageId", requireLogin, getRawGmailMessageById);

export default router;
