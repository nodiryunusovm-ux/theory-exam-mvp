import { asyncHandler } from '../utils/asyncHandler.js';
import * as battleService from '../services/battle.service.js';

// @route  POST /api/battles
export const createBattle = asyncHandler(async (req, res) => {
  const { topicId } = req.body;
  if (!topicId) return res.status(400).json({ success: false, message: 'topicId is required' });
  const battle = await battleService.createBattle(req.user._id, topicId);
  res.status(201).json({ success: true, data: { battle } });
});

// @route  GET /api/battles/code/:code
export const getBattleByCode = asyncHandler(async (req, res) => {
  const battle = await battleService.getBattleByCode(req.params.code);
  res.json({ success: true, data: { battle } });
});

// @route  POST /api/battles/join/:code
export const joinBattle = asyncHandler(async (req, res) => {
  const { battle, questions } = await battleService.joinBattle(req.user._id, req.params.code);
  res.json({ success: true, data: { battle, questions } });
});

// @route  GET /api/battles/:id/questions
export const getBattleQuestions = asyncHandler(async (req, res) => {
  const { battle, questions } = await battleService.getBattleQuestions(req.params.id, req.user._id);
  res.json({ success: true, data: { battle, questions } });
});

// @route  POST /api/battles/:id/submit
export const submitBattle = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ success: false, message: 'answers array is required' });
  }
  const result = await battleService.submitBattleAnswers(req.params.id, req.user._id, answers);
  res.json({ success: true, data: result });
});

// @route  GET /api/battles
export const getMyBattles = asyncHandler(async (req, res) => {
  const battles = await battleService.getUserBattles(req.user._id);
  res.json({ success: true, data: { battles } });
});

// @route  GET /api/battles/leaderboard
export const getLeaderboard = asyncHandler(async (req, res) => {
  const leaderboard = await battleService.getLeaderboard();
  res.json({ success: true, data: { leaderboard } });
});
