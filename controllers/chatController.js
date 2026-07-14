const Chat = require("../models/Chat");
const { asyncHandler } = require("../middleware/errorHandler");
const { getAIResponse } = require("../utils/aiService");

// @desc   Get all conversations for the logged-in user (most recent first)
// @route  GET /api/chats
// @access Private
const getChats = asyncHandler(async (req, res) => {
  const chats = await Chat.find({ user: req.user._id })
    .sort({ updatedAt: -1 })
    .select("title createdAt updatedAt");
  res.json(chats);
});

// @desc   Get a single conversation with full message history
// @route  GET /api/chats/:id
// @access Private
const getChatById = asyncHandler(async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    res.status(404);
    throw new Error("Conversation not found");
  }
  res.json(chat);
});

// @desc   Create a new, empty conversation
// @route  POST /api/chats
// @access Private
const createChat = asyncHandler(async (req, res) => {
  const chat = await Chat.create({ user: req.user._id, messages: [] });
  res.status(201).json(chat);
});

// @desc   Delete a conversation
// @route  DELETE /api/chats/:id
// @access Private
const deleteChat = asyncHandler(async (req, res) => {
  const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    res.status(404);
    throw new Error("Conversation not found");
  }
  res.json({ message: "Conversation deleted" });
});

// @desc   Send a message in a conversation and get the AI's reply
// @route  POST /api/chats/:id/messages
// @access Private
const sendMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content || !content.trim()) {
    res.status(400);
    throw new Error("Message content cannot be empty");
  }

  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  chat.messages.push({ role: "user", content });

  // Auto-title the conversation from the first message
  if (chat.messages.length === 1) {
    chat.title = content.trim().slice(0, 50);
  }

  // Build history in the shape the AI provider expects
  const history = chat.messages.map((m) => ({ role: m.role, content: m.content }));

  const aiReply = await getAIResponse(history);

  chat.messages.push({ role: "assistant", content: aiReply });
  await chat.save();

  res.json(chat);
});

module.exports = { getChats, getChatById, createChat, deleteChat, sendMessage };
