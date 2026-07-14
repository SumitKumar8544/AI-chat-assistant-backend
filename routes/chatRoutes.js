const express = require("express");
const {
  getChats,
  getChatById,
  createChat,
  deleteChat,
  sendMessage,
} = require("../controllers/chatController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.route("/").get(getChats).post(createChat);
router.route("/:id").get(getChatById).delete(deleteChat);
router.post("/:id/messages", sendMessage);

module.exports = router;
