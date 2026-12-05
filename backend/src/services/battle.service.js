import { Battle } from '../models/Battle.model.js';
import { User } from '../models/User.model.js';
import { Topic } from '../models/Topic.model.js';
import { Question } from '../models/Question.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getRandomQuestions } from './question.service.js';
import { calculateLevel } from './test.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';
import { gradeAnswers, getMapEntry } from '../utils/grading.js';

const XP_WIN = 150;
const XP_PARTICIPATE = 30;

const POPULATE_PEOPLE = [
  { path: 'topic', select: 'title title_uz title_ru' },
  { path: 'creator', select: 'name' },
  { path: 'opponent', select: 'name' },
  { path: 'winner', select: 'name' },
];

const publicResult = (r) =>
  r
    ? { score: r.score, correctCount: r.correctCount, timeTotal: r.timeTotal, completedAt: r.completedAt }
    : null;

/**
 * What a battle looks like to the client. Never includes the shuffle maps
 * (they hold the correct option for every question), the populated
 * questions (they hold `isCorrect`), or per-question answers.
 */
export const toPublicBattle = (battle) => {
  const b = battle?.toObject ? battle.toObject() : battle;
  return {
    _id: b._id,
    inviteCode: b.inviteCode,
    topic: b.topic,
    creator: b.creator,
    opponent: b.opponent,
    winner: b.winner,
    status: b.status,
    xpReward: b.xpReward,
    questionCount: (b.questions || []).length,
    creatorResult: publicResult(b.creatorResult),
    opponentResult: publicResult(b.opponentResult),
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
};

const idOf = (ref) => (ref?._id ?? ref)?.toString();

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
      image: q.image || null,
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

  return toPublicBattle(await battle.populate(POPULATE_PEOPLE));
};

export const getBattleByCode = async (inviteCode) => {
  const battle = await Battle.findOne({ inviteCode }).populate(POPULATE_PEOPLE);
  if (!battle) throw new ApiError(404, 'Battle not found');
  return toPublicBattle(battle);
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

  // Atomic, so two people opening the same invite can't both join.
  const joined = await Battle.findOneAndUpdate(
    { _id: battle._id, status: 'waiting', opponent: null },
    {
      $set: {
        opponent: userId,
        status: 'active',
        opponentShuffleMap: shuffleMap,
        'opponentResult.startedAt': new Date(),
      },
    },
    { new: true }
  ).populate(POPULATE_PEOPLE);
  if (!joined) throw new ApiError(400, 'Battle already started');

  return { battle: toPublicBattle(joined), questions: safeQuestions };
};

export const getBattleQuestions = async (battleId, userId) => {
  const battle = await Battle.findById(battleId).populate('questions');
  if (!battle) throw new ApiError(404, 'Battle not found');

  const isCreator = battle.creator.toString() === userId.toString();
  const isOpponent = battle.opponent?.toString() === userId.toString();
  if (!isCreator && !isOpponent) throw new ApiError(403, 'Not a participant');

  const publicBattle = toPublicBattle(await battle.populate(POPULATE_PEOPLE));

  // Creator gets their shuffle on first call (generate + save if not yet)
  if (isCreator && (!battle.creatorShuffleMap || battle.creatorShuffleMap.size === 0)) {
    const { safeQuestions, shuffleMap } = buildPlayerQuestions(battle.questions);
    await Battle.updateOne(
      { _id: battle._id },
      { $set: { creatorShuffleMap: shuffleMap, 'creatorResult.startedAt': new Date() } }
    );
    return { battle: publicBattle, questions: safeQuestions };
  }

  // Return already-generated shuffle for this player
  const shuffleMap = isCreator ? battle.creatorShuffleMap : battle.opponentShuffleMap;
  const strip = (o) => ({ text: o?.text, text_uz: o?.text_uz, text_ru: o?.text_ru });
  const safeQuestions = battle.questions.map((q) => {
    const options = q.answers || q.options || [];
    const mapEntry = getMapEntry(shuffleMap, q._id.toString());
    const base = { _id: q._id, text: q.text, text_uz: q.text_uz, text_ru: q.text_ru, image: q.image || null };

    if (!mapEntry) return { ...base, options: options.map(strip) };

    // Reconstruct shuffled order from map
    const shuffled = new Array(options.length);
    Object.entries(mapEntry.originalToShuffled).forEach(([origIdx, shuffledIdx]) => {
      shuffled[shuffledIdx] = strip(options[Number(origIdx)]);
    });
    return { ...base, options: shuffled.filter(Boolean) };
  });

  return { battle: publicBattle, questions: safeQuestions };
};

export const submitBattleAnswers = async (battleId, userId, answers) => {
  const battle = await Battle.findById(battleId);
  if (!battle) throw new ApiError(404, 'Battle not found');
  if (battle.status === 'waiting') throw new ApiError(400, 'Battle not started yet');
  if (battle.status === 'completed') throw new ApiError(400, 'Battle already completed');

  const isCreator = battle.creator.toString() === userId.toString();
  const isOpponent = battle.opponent?.toString() === userId.toString();
  if (!isCreator && !isOpponent) throw new ApiError(403, 'Not a participant');

  const side = isCreator ? 'creatorResult' : 'opponentResult';
  if (battle[side]?.completedAt) throw new ApiError(400, 'You have already submitted this battle');

  // Use this player's shuffle map for grading
  const shuffleMap = isCreator ? battle.creatorShuffleMap : battle.opponentShuffleMap;

  const questions = await Question.find({ _id: { $in: battle.questions } });
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  const { graded, correctCount, score } = gradeAnswers({
    questionIds: battle.questions,
    questionMap,
    shuffleMap,
    answers,
  });

  const now = new Date();
  const startedAt = battle[side]?.startedAt;
  // Tie-breaker time is measured on the server when possible.
  const timeTotal = startedAt
    ? now.getTime() - new Date(startedAt).getTime()
    : graded.reduce((sum, g) => sum + g.timeSpent, 0);

  const playerResult = {
    score,
    correctCount,
    timeTotal,
    answers: graded.map((g) => ({
      question: g.question._id,
      selectedOption: g.selectedOption,
      isCorrect: g.isCorrect,
      timeSpent: g.timeSpent,
    })),
    startedAt: startedAt || null,
    completedAt: now,
  };

  // Atomic: a player can submit only once, even with parallel requests.
  const updated = await Battle.findOneAndUpdate(
    { _id: battle._id, status: 'active', [`${side}.completedAt`]: null },
    { $set: { [side]: playerResult } },
    { new: true }
  );
  if (!updated) throw new ApiError(400, 'You have already submitted this battle');

  const creatorDone = updated.creatorResult?.completedAt != null;
  const opponentDone = updated.opponentResult?.completedAt != null;
  let battleStatus = updated.status;

  if (creatorDone && opponentDone) {
    const cScore = updated.creatorResult.score;
    const oScore = updated.opponentResult.score;
    const cTime = updated.creatorResult.timeTotal;
    const oTime = updated.opponentResult.timeTotal;

    let winnerId = null;
    if (cScore > oScore) winnerId = updated.creator;
    else if (oScore > cScore) winnerId = updated.opponent;
    else if (cTime < oTime) winnerId = updated.creator; // tie → faster wins
    else if (oTime < cTime) winnerId = updated.opponent;

    // Only one request can move the battle to "completed" and hand out XP.
    const finalized = await Battle.findOneAndUpdate(
      { _id: updated._id, status: 'active' },
      { $set: { status: 'completed', winner: winnerId } },
      { new: true }
    );
    if (finalized) {
      await awardBattleXP(finalized, winnerId);
      battleStatus = 'completed';
    }
  }

  return {
    score,
    correctCount,
    totalQuestions: questionMap.size,
    battleStatus,
    waitingForOpponent: !(creatorDone && opponentDone),
  };
};

const awardBattleXP = async (battle, winnerId) => {
  const creatorId = idOf(battle.creator);
  const opponentId = idOf(battle.opponent);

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
    const loserId = idOf(winnerId) === creatorId ? opponentId : creatorId;
    await updateUser(idOf(winnerId), XP_WIN);
    if (loserId) await updateUser(loserId, XP_PARTICIPATE);
  }
};

export const getUserBattles = async (userId) => {
  const battles = await Battle.find({ $or: [{ creator: userId }, { opponent: userId }] })
    .select('-creatorShuffleMap -opponentShuffleMap')
    .populate(POPULATE_PEOPLE)
    .sort({ createdAt: -1 })
    .limit(20);
  return battles.map(toPublicBattle);
};

export const getLeaderboard = async () => {
  return User.find({ role: 'user' })
    .select('name xp level streak')
    .sort({ xp: -1 })
    .limit(10);
};
