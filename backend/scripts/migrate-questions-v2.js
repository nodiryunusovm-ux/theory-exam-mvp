/**
 * Migration: old Question/Topic schema → new Question schema with
 * per-question image + video, and `answers[]` instead of `options[]`.
 *
 * WHAT THIS MIGRATES
 * ───────────────────
 * 1. Question.options[]      →  Question.answers[]   (renamed, same shape)
 * 2. Question.imageUrl       →  Question.image.url    (if it existed)
 * 3. Question.explanationVideoUrl / explanationVideoFilename
 *                             →  Question.video.{url, videoType:'upload'}
 * 4. Topic.videoUrl (the OLD per-topic lesson video) is NOT copied to
 *    every question — there is no reliable way to know which question
 *    that lesson video was "about". Instead it is reported in the dry
 *    run summary so you can decide manually (see step 5 below).
 *
 * SAFETY
 * ──────
 * - Defaults to DRY RUN: prints what WOULD change, writes nothing.
 * - Pass --apply to actually write changes.
 * - Before writing, takes a JSON backup of every Question and Topic
 *   document into backend/scripts/backups/<timestamp>/.
 * - Safe to re-run: documents already in the new shape (already have
 *   `answers` and no `options`) are skipped automatically.
 *
 * USAGE
 * ─────
 *   node scripts/migrate-questions-v2.js                 # dry run
 *   node scripts/migrate-questions-v2.js --apply          # writes changes
 *   node scripts/migrate-questions-v2.js --apply --yes    # skip confirmation prompt
 */

import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import dotenv from 'dotenv';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('❌ MONGO_URI not set. Copy .env.example to .env and fill it in first.');
  process.exit(1);
}

const APPLY = process.argv.includes('--apply');
const SKIP_CONFIRM = process.argv.includes('--yes');

// ── Raw collections (bypassing Mongoose models/schemas on purpose) ──────────
// We talk to the collections directly because the OLD documents won't
// validate against the NEW Question schema (e.g. missing `answers`,
// extra `options` field) — using raw collection access lets us read
// and write whatever shape currently exists without schema rejection.

async function main() {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  QUESTION SCHEMA MIGRATION  —  ${APPLY ? '🔴 APPLY MODE' : '🟡 DRY RUN'}`);
  console.log('='.repeat(60));

  await mongoose.connect(MONGO_URI);
  console.log(`✅ Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}\n`);

  const db = mongoose.connection.db;
  const questionsCol = db.collection('questions');
  const topicsCol = db.collection('topics');

  const allQuestions = await questionsCol.find({}).toArray();
  const allTopics = await topicsCol.find({}).toArray();

  console.log(`Found ${allQuestions.length} question document(s), ${allTopics.length} topic document(s).\n`);

  // ── Classify questions ─────────────────────────────────────────────────
  const toMigrate = [];
  const alreadyNew = [];
  const skippedInvalid = [];

  for (const q of allQuestions) {
    const hasOldOptions = Array.isArray(q.options);
    const hasNewAnswers = Array.isArray(q.answers);

    if (hasNewAnswers && !hasOldOptions) {
      alreadyNew.push(q);
      continue;
    }
    if (!hasOldOptions) {
      skippedInvalid.push(q);
      continue;
    }
    toMigrate.push(q);
  }

  console.log(`  → ${toMigrate.length} question(s) need migration (have old "options")`);
  console.log(`  → ${alreadyNew.length} question(s) already in new shape (skipped)`);
  if (skippedInvalid.length) {
    console.log(`  ⚠ ${skippedInvalid.length} question(s) have neither "options" nor "answers" — skipped, needs manual review:`);
    skippedInvalid.forEach((q) => console.log(`      _id=${q._id}`));
  }

  // ── Topics with an old per-topic lesson video ───────────────────────────
  const topicsWithVideo = allTopics.filter((t) => t.videoUrl);
  if (topicsWithVideo.length) {
    console.log(`\n  ℹ ${topicsWithVideo.length} topic(s) still have an old "videoUrl" field:`);
    topicsWithVideo.forEach((t) => {
      const title = t.title_uz || t.title || t._id;
      console.log(`      "${title}" → ${t.videoUrl}`);
    });
    console.log(
      '    These are topic-level lesson videos. The new schema has no place for\n' +
      '    them (video now lives per-question). This script will NOT delete\n' +
      '    them automatically. Decide manually: either (a) attach the video\n' +
      '    to a specific representative question for that topic via the admin\n' +
      '    panel, or (b) just leave the field — it will be ignored by all new\n' +
      '    code paths and can be dropped later without harm.'
    );
  }

  if (toMigrate.length === 0) {
    console.log('\n✅ Nothing to migrate. Database is already in the new shape.');
    await mongoose.disconnect();
    return;
  }

  // ── Build the migration plan (preview) ──────────────────────────────────
  console.log(`\n${'─'.repeat(60)}`);
  console.log('PREVIEW OF CHANGES (first 3 shown)');
  console.log('─'.repeat(60));

  const plans = toMigrate.map((q) => buildPlan(q));
  plans.slice(0, 3).forEach((p, i) => {
    console.log(`\n[${i + 1}] Question _id=${p._id}`);
    console.log(`    text: ${(p.preview.text || '').slice(0, 60)}`);
    console.log(`    options[${p.preview.optionsCount}] → answers[${p.preview.optionsCount}]`);
    if (p.preview.hadImage) console.log(`    imageUrl → image.url: ${p.preview.imageUrl}`);
    if (p.preview.hadExplanationVideo) console.log(`    explanationVideoUrl → video.url: ${p.preview.explanationVideoUrl}`);
  });
  if (plans.length > 3) console.log(`\n  ...and ${plans.length - 3} more.`);

  if (!APPLY) {
    console.log(`\n${'='.repeat(60)}`);
    console.log('🟡 DRY RUN COMPLETE — no changes were written.');
    console.log('   Re-run with --apply to write these changes for real.');
    console.log('='.repeat(60) + '\n');
    await mongoose.disconnect();
    return;
  }

  // ── Confirm before writing ───────────────────────────────────────────────
  if (!SKIP_CONFIRM) {
    const confirmed = await askConfirmation(
      `\n⚠  About to MODIFY ${plans.length} document(s) in "${mongoose.connection.name}".\n` +
      `   A backup will be written first. Continue? (yes/no): `
    );
    if (!confirmed) {
      console.log('Aborted by user. No changes made.');
      await mongoose.disconnect();
      return;
    }
  }

  // ── Backup ────────────────────────────────────────────────────────────────
  const backupDir = writeBackup(allQuestions, allTopics);
  console.log(`\n✅ Backup written to: ${backupDir}`);

  // ── Apply ─────────────────────────────────────────────────────────────────
  console.log('\nApplying migration...');
  let success = 0, failed = 0;

  for (const plan of plans) {
    try {
      await questionsCol.updateOne(
        { _id: plan._id },
        { $set: plan.set, $unset: plan.unset }
      );
      success++;
    } catch (err) {
      failed++;
      console.error(`  ❌ Failed _id=${plan._id}: ${err.message}`);
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ Migration complete: ${success} succeeded, ${failed} failed.`);
  console.log(`   Backup location: ${backupDir}`);
  console.log('='.repeat(60) + '\n');

  await mongoose.disconnect();
}

/**
 * Builds the MongoDB $set / $unset plan for one legacy question document.
 * Does not mutate the input document.
 */
function buildPlan(q) {
  const set = {};
  const unset = {};

  // 1. options[] → answers[]  (same shape: { text, text_uz, text_ru, isCorrect })
  set.answers = (q.options || []).map((o) => ({
    text: o.text || '',
    text_uz: o.text_uz || o.text || '',
    text_ru: o.text_ru || '',
    isCorrect: !!o.isCorrect,
  }));
  unset.options = '';

  // 2. imageUrl → image.url
  const hadImage = !!q.imageUrl;
  if (hadImage) {
    set.image = {
      url: q.imageUrl,
      publicId: null,
      alt: '',
      alt_uz: '',
      alt_ru: '',
    };
    unset.imageUrl = '';
  } else if (!q.image) {
    // Ensure every migrated doc has at least an empty image object
    set.image = { url: null, publicId: null, alt: '', alt_uz: '', alt_ru: '' };
  }

  // 3. explanationVideoUrl / explanationVideoFilename → video.{url, videoType}
  const hadExplanationVideo = !!q.explanationVideoUrl;
  if (hadExplanationVideo) {
    set.video = {
      videoType: 'upload',
      url: q.explanationVideoUrl,
      youtubeId: null,
      thumbnail: null,
      title: '', title_uz: '', title_ru: '',
      description: '',
      duration: null,
    };
    unset.explanationVideoUrl = '';
    unset.explanationVideoFilename = '';
  } else if (!q.video) {
    set.video = { videoType: null, url: null, youtubeId: null, thumbnail: null };
  }

  // Bilingual text/explanation fallback — ensure _uz/_ru exist even if
  // the old doc only had the single un-suffixed field.
  if (!q.text_uz && q.text) set.text_uz = q.text;
  if (!q.explanation_uz && q.explanation) set.explanation_uz = q.explanation;

  return {
    _id: q._id,
    set,
    unset,
    preview: {
      text: q.text_uz || q.text,
      optionsCount: (q.options || []).length,
      hadImage,
      imageUrl: q.imageUrl,
      hadExplanationVideo,
      explanationVideoUrl: q.explanationVideoUrl,
    },
  };
}

/** Writes a timestamped JSON backup of all questions + topics before any write. */
function writeBackup(questions, topics) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(process.cwd(), 'scripts', 'backups', timestamp);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'questions.json'), JSON.stringify(questions, null, 2));
  fs.writeFileSync(path.join(dir, 'topics.json'), JSON.stringify(topics, null, 2));
  return dir;
}

function askConfirmation(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(/^y(es)?$/i.test(answer.trim()));
    });
  });
}

main().catch((err) => {
  console.error('\n❌ Migration script crashed:', err);
  process.exit(1);
});
