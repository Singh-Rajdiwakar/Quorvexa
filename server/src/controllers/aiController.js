import * as aiService from '../services/aiService.js';

export async function replySuggestions(req, res, next) {
  try {
    const data = await aiService.getReplySuggestions(req.params.chatId, req.user.userId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function summarize(req, res, next) {
  try {
    const data = await aiService.summarizeChat(req.params.chatId, req.user.userId, Number(req.query.limit || 60));
    res.json(data);
  } catch (error) {
    next(error);
  }
}
