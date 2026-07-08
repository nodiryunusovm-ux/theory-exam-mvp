import { Battle } from '../models/Battle.model.js';
import { User } from '../models/User.model.js';
import { Topic } from '../models/Topic.model.js';
import { Question } from '../models/Question.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getRandomQuestions } from './question.service.js';
import { calculateLevel } from './test.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';

const XP_WIN = 150;
const XP_PARTICIPATE = 30;

/**
 * Builds a safe question list with shuffled options for one player.
 * Generates a fresh shuffle map (each player sees different order).
 */
const buildPlayerQuestions = (questions) => {
  const shuffleMap = {};
  const safeQuestions = questions.map((q) => {
    const { shuffledOptions, correctIndex, originalToShuffled } = shuffleOptions(q.answers || q.options || []);
    shuffleMap[q._id.toString()] = { correctIndex, originalToShuffled };
    return {
      _id: q._id,
      text: q.text,
      text_uz: q.text_uz,
      text_ru: q.text_ru,
      imageUrl: q.imageUrl || null,
      options: shuffledOptions,
    };
  });
  return { safeQuestions, shuffleMap };
};

export const createBattle = async (userId, topicId) => {
  const topic = await Topic.findById(topicId);
  if (!topic || !topic.isPublished) throw new ApiError(404, 'Topic not found');

  // 20 random questions — same set for both players (different shuffle order)
  const questions = await getRandomQuestions(topicId, 20);
  if (questions.length < 5) throw new ApiError(400, 'Not enough questions in this topic');

  const battle = await Battle.create({
    creator: userId,
    topic: topicId,
    questions: questions.map((q) => q._id),
  });

  return battle;
};

export const getBattleByCode = async (inviteCode) => {
  const battle = await Battle.findOne({ inviteCode })
    .populate('topic', 'title title_uz title_ru')
    .populate('creator', 'name')
    .populate('opponent', 'name')
    .populate('winner', 'name');
  if (!battle) throw new ApiError(404, 'Battle not found');
  return battle;
};

export const joinBattle = async (userId, inviteCode) => {
  const battle = await Battle.findOne({ inviteCode }).populate('questions');
  if (!battle) throw new ApiError(404, 'Battle not found');
  if (battle.status !== 'waiting') throw new ApiError(400, 'Battle already started');
  if (battle.creator.toString() === userId.toString()) {
    throw new ApiError(400, 'You cannot join your own battle');
  }

  // Generate opponent's shuffle map (fresh random order)
  const { safeQuestions, shuffleMap } = buildPlayerQuestions(battle.questions);

  battle.opponent = userId;
  battle.status = 'active';
  battle.opponentShuffleMap = shuffleMap;
  await battle.save();

  return { battle, questions: safeQuestions };
};

export const getBattleQuestions = async (battleId, userId) => {
  const battle = await Battle.findById(battleId).populate('questions');
  if (!battle) throw new ApiError(404, 'Battle not found');

  const isCreator = battle.creator.toString() === userId.toString();
  const isOpponent = battle.opponent?.toString() === userId.toString();
  if (!isCreator && !isOpponent) throw new ApiError(403, 'Not a participant');

  // Creator gets their shuffle on first call (generate + save if not yet)
  if (isCreator && (!battle.creatorShuffleMap || battle.creatorShuffleMap.size === 0)) {
    const { safeQuestions, shuffleMap } = buildPlayerQuestions(battle.questions);
    battle.creatorShuffleMap = shuffleMap;
    await battle.save();
    return { battle, questions: safeQuestions };
  }

  // Return already-generated shuffle for this player
  const shuffleMap = isCreator ? battle.creatorShuffleMap : battle.opponentShuffleMap;
  const safeQuestions = battle.questions.map((q) => {
    const qId = q._id.toString();
    const mapEntry = shuffleMap?.get ? shuffleMap.get(qId) : shuffleMap?.[qId];

    if (!mapEntry) {
      // Fallback: no shuffle map entry yet, strip isCorrect only
      return {
        _id: q._id,
        text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
        imageUrl: q.imageUrl || null,
        options: (q.answers || q.options || []).map((o) => ({ text: o.text, text_uz: o.text_uz, text_ru: o.text_ru })),
      };
    }

    // Reconstruct shuffled order from map
    const shuffled = new Array((q.answers || q.options || []).length);
    Object.entries(mapEntry.originalToShuffled).forEach(([origIdx, shuffledIdx]) => {
      const o = (q.answers || q.options || [])[Number(origIdx)];
      shuffled[shuffledIdx] = { text: o.text, text_uz: o.text_uz, text_ru: o.text_ru };
    });

    return {
      _id: q._id,
      text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
      imageUrl: q.imageUrl || null,
      options: shuffled.filter(Boolean),
    };
  });

  return { battle, questions: safeQuestions };
};

export const submitBattleAnswers = async (battleId, userId, answers) => {
  const battle = await Battle.findById(battleId).populate('questions');
  if (!battle) throw new ApiError(404, 'Battle not found');
  if (battle.status === 'waiting') throw new ApiError(400, 'Battle not started yet');
  if (battle.status === 'completed') throw new ApiError(400, 'Battle already completed');

  const isCreator = battle.creator.toString() === userId.toString();
  const isOpponent = battle.opponent?.toString() === userId.toString();
  if (!isCreator && !isOpponent) throw new ApiError(403, 'Not a participant');

  // Use this player's shuffle map for grading
  const shuffleMap = isCreator ? battle.creatorShuffleMap : battle.opponentShuffleMap;

  // Fetch full questions for correct answer data
  const questions = await Question.find({ _id: { $in: battle.questions.map((q) => q._id) } });
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let correctCount = 0;
  let timeTotal = 0;
  const gradedAnswers = [];

  for (const answer of answers) {
    const qId = answer.questionId;
    const question = questionMap.get(qId);
    if (!question) continue;

    const mapEntry = shuffleMap?.get ? shuffleMap.get(qId) : shuffleMap?.[qId];
    let isCorrect;

    if (mapEntry) {
      isCorrect = answer.selectedOption === mapEntry.correctIndex;
    } else {
      isCorrect = (question.answers || question.options || [])[answer.selectedOption]?.isCorrect === true;
    }

    if (isCorrect) correctCount++;
    timeTotal += answer.timeSpent || 0;
    gradedAnswers.push({
      question: question._id,
      selectedOption: answer.selectedOption,
      isCorrect,
      timeSpent: answer.timeSpent || 0,
    });
  }

  const score = gradedAnswers.length > 0
    ? Math.round((correctCount / gradedAnswers.length) * 100) : 0;

  const playerResult = { score, correctCount, timeTotal, answers: gradedAnswers, completedAt: new Date() };

  if (isCreator) battle.creatorResult = playerResult;
  else battle.opponentResult = playerResult;

  // Check if both finished
  const creatorDone = battle.creatorResult?.completedAt != null;
  const opponentDone = battle.opponentResult?.completedAt != null;

  if (creatorDone && opponentDone) {
    battle.status = 'completed';
    const cScore = battle.creatorResult.score;
    const oScore = battle.opponentResult.score;
    const cTime = battle.creatorResult.timeTotal;
    const oTime = battle.opponentResult.timeTotal;

    let winnerId = null;
    if (cScore > oScore) winnerId = battle.creator;
    else if (oScore > cScore) winnerId = battle.opponent;
    else if (cTime < oTime) winnerId = battle.creator; // tie → faster wins
    else if (oTime < cTime) winnerId = battle.opponent;

    battle.winner = winnerId;
    await battle.save();
    await awardBattleXP(battle, winnerId);
  } else {
    await battle.save();
  }

  return {
    score,
    correctCount,
    totalQuestions: gradedAnswers.length,
    battleStatus: battle.status,
    waitingForOpponent: !(creatorDone && opponentDone),
  };
};

const awardBattleXP = async (battle, winnerId) => {
  const creatorId = battle.creator.toString();
  const opponentId = battle.opponent?.toString();

  const updateUser = async (uid, xpToAdd) => {
    const user = await User.findById(uid);
    if (!user) return;
    user.xp += xpToAdd;
    user.level = calculateLevel(user.xp);
    await user.save();
  };

  if (!winnerId) {
    await updateUser(creatorId, XP_PARTICIPATE);
    if (opponentId) await updateUser(opponentId, XP_PARTICIPATE);
  } else {
    const loserId = winnerId.toString() === creatorId ? opponentId : creatorId;
    await updateUser(winnerId.toString(), XP_WIN);
    if (loserId) await updateUser(loserId, XP_PARTICIPATE);
  }
};

export const getUserBattles = async (userId) => {
  return Battle.find({ $or: [{ creator: userId }, { opponent: userId }] })
    .populate('topic', 'title title_uz title_ru')
    .populate('creator', 'name')
    .populate('opponent', 'name')
    .populate('winner', 'name')
    .sort({ createdAt: -1 })
    .limit(20);
};

export const getLeaderboard = async () => {
  return User.find({ role: 'user' })
    .select('name xp level streak')
    .sort({ xp: -1 })
    .limit(10);
};
