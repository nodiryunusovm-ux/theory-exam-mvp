import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';
import {
  getTopicsApi, createTopicApi, updateTopicApi, deleteTopicApi, uploadTopicThumbnailApi,
} from '../features/topics/topicsApi';
import {
  getQuestionsApi, createQuestionApi, updateQuestionApi, deleteQuestionApi,
  uploadQuestionImageApi, deleteQuestionImageApi,
  uploadQuestionVideoApi, setYoutubeVideoApi, deleteQuestionVideoApi,
} from '../features/admin/questionsApi';

import { mediaUrl } from '../services/media';

export default function AdminPage() {
  const { user } = useAuth();
  const { lang } = useLang();
  const navigate = useNavigate();
  const [tab, setTab] = useState('topics');
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTopics = async () => {
    setIsLoading(true);
    try { const d = await getTopicsApi(); setTopics(d); }
    catch (e) { setError(e.message); }
    finally { setIsLoading(false); }
  };

  const loadQuestions = async (topicId) => {
    try {
      const d = await getQuestionsApi(topicId);
      setQuestions(d.questions || d);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { if (user && user.role !== 'admin') navigate('/dashboard'); }, [user, navigate]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadTopics(); }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (selectedTopic) loadQuestions(selectedTopic._id); }, [selectedTopic]);

  const getTopicName = (tp) => tp?.[`title_${lang}`] || tp?.title_uz || tp?.title || '';

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-8 lg:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <Badge tone="danger" className="mb-2">Admin Panel</Badge>
              <h1 className="text-2xl font-extrabold text-theme">Kontent boshqaruvi</h1>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-danger-300 bg-danger-500/5 px-4 py-3 text-sm text-danger-600">{error}</div>
          )}

          {/* Tabs */}
          <div className="mb-6 flex border-b border-theme">
            {['topics', 'questions'].map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-3 text-sm font-semibold capitalize transition-colors ${
                  tab === t ? 'border-b-2 border-primary-500 text-primary-500' : 'text-theme2 hover:text-theme'
                }`}>
                {t === 'topics' ? 'Mavzular' : 'Savollar'}
              </button>
            ))}
          </div>

          {isLoading ? <Spinner size="lg" /> : tab === 'topics' ? (
            <TopicsTab topics={topics} onRefresh={loadTopics} lang={lang}
              onManageQuestions={(tp) => { setSelectedTopic(tp); setTab('questions'); }} />
          ) : (
            <QuestionsTab topics={topics} selectedTopic={selectedTopic} setSelectedTopic={setSelectedTopic}
              questions={questions} lang={lang}
              onRefresh={() => selectedTopic && loadQuestions(selectedTopic._id)}
              getTopicName={getTopicName} />
          )}
        </div>
      </main>
    </div>
  );
}

/* ── TOPICS TAB ────────────────────────────────────────────── */
function TopicsTab({ topics, onRefresh, lang, onManageQuestions }) {
  const [showForm, setShowForm] = useState(false);
  const [editTopic, setEditTopic] = useState(null);
  const [uploading, setUploading] = useState({});
  const getTopicName = (tp) => tp?.[`title_${lang}`] || tp?.title_uz || '';

  const handleDelete = async (id) => {
    if (!confirm('Mavzu va uning barcha savollarini o\'chirishni xohlaysizmi?')) return;
    try { await deleteTopicApi(id); onRefresh(); } catch (e) { alert(e.message); }
  };

  const handleToggle = async (tp) => {
    try { await updateTopicApi(tp._id, { isPublished: !tp.isPublished }); onRefresh(); }
    catch (e) { alert(e.message); }
  };

  const handleThumbnail = async (topicId, file) => {
    setUploading((p) => ({ ...p, [topicId]: true }));
    try { await uploadTopicThumbnailApi(topicId, file); onRefresh(); }
    catch (e) { alert(e.message); }
    finally { setUploading((p) => ({ ...p, [topicId]: false })); }
  };

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setEditTopic(null); setShowForm(true); }} variant="primary" size="sm">
          + Yangi mavzu
        </Button>
      </div>

      {(showForm || editTopic) && (
        <TopicForm initial={editTopic}
          onSave={async (d) => {
            try {
              editTopic ? await updateTopicApi(editTopic._id, d) : await createTopicApi(d);
              setShowForm(false); setEditTopic(null); onRefresh();
            } catch (e) { alert(e.message); }
          }}
          onCancel={() => { setShowForm(false); setEditTopic(null); }} />
      )}

      {topics.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-12 text-center">
          <p className="text-3xl">📂</p>
          <p className="mt-3 font-bold text-theme">Mavzular yo'q</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {topics.map((tp) => (
            <div key={tp._id} className="rounded-xl border border-theme bg-surface p-5" style={{ boxShadow: 'var(--card-shadow)' }}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-theme">{getTopicName(tp)}</h3>
                    <Badge tone={tp.isPublished ? 'success' : 'neutral'}>{tp.isPublished ? 'Nashr qilingan' : 'Qoralama'}</Badge>
                    <Badge tone="primary">{tp.questionCount} savol</Badge>
                  </div>
                  {tp.thumbnailUrl && (
                    <img src={mediaUrl(tp.thumbnailUrl)} alt="thumb" className="mt-2 h-16 w-24 rounded-lg object-cover" />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => onManageQuestions(tp)}>Savollar</Button>
                  <Button size="sm" variant="secondary" onClick={() => setEditTopic(tp)}>Tahrirlash</Button>
                  <Button size="sm" variant="secondary" onClick={() => handleToggle(tp)}>
                    {tp.isPublished ? 'Yashirish' : 'Nashr qilish'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(tp._id)}>O'chirish</Button>
                </div>
              </div>
              <div className="mt-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-theme2 hover:text-primary-500">
                  {uploading[tp._id] ? '⏳ Yuklanmoqda...' : '📷 Muqova rasmini yuklash'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleThumbnail(tp._id, e.target.files[0])} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── TOPIC FORM ────────────────────────────────────────────── */
function TopicForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    title_uz: initial?.title_uz || '', title_ru: initial?.title_ru || '',
    description_uz: initial?.description_uz || '', description_ru: initial?.description_ru || '',
    order: initial?.order ?? 0,
  });

  return (
    <div className="mb-6 rounded-xl border border-primary-300 bg-primary-500/5 p-6">
      <h3 className="mb-4 font-bold text-theme">{initial ? 'Mavzuni tahrirlash' : 'Yangi mavzu'}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {[['title_uz','Sarlavha (UZ)','Yo\'l belgilari'],['title_ru','Заголовок (RU)','Дорожные знаки']].map(([k, label, ph]) => (
          <div key={k}>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">{label}</label>
            <input className="w-full rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} />
          </div>
        ))}
        {[['description_uz','Tavsif (UZ)','Mavzu tavsifi...'],['description_ru','Описание (RU)','Описание темы...']].map(([k, label, ph]) => (
          <div key={k}>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">{label}</label>
            <textarea rows={2} className="w-full rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} />
          </div>
        ))}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-theme2">Tartib raqami</label>
          <input type="number" className="w-32 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
            value={form.order} onChange={(e) => setForm((p) => ({ ...p, order: Number(e.target.value) }))} />
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <Button onClick={() => onSave(form)} variant="primary" size="sm">{initial ? 'Saqlash' : 'Yaratish'}</Button>
        <Button onClick={onCancel} variant="ghost" size="sm">Bekor qilish</Button>
      </div>
    </div>
  );
}

/* ── QUESTIONS TAB ─────────────────────────────────────────── */
function QuestionsTab({ topics, selectedTopic, setSelectedTopic, questions, lang, onRefresh, getTopicName }) {
  const [showForm, setShowForm] = useState(false);
  const [editQuestion, setEditQuestion] = useState(null);

  const handleDelete = async (id) => {
    if (!confirm('Bu savolni o\'chirishni xohlaysizmi?')) return;
    try { await deleteQuestionApi(id); onRefresh(); } catch (e) { alert(e.message); }
  };

  const handleToggle = async (q) => {
    try { await updateQuestionApi(q._id, { isPublished: !q.isPublished }); onRefresh(); }
    catch (e) { alert(e.message); }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <select value={selectedTopic?._id || ''} onChange={(e) => setSelectedTopic(topics.find((t) => t._id === e.target.value) || null)}
          className="rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500">
          <option value="">Mavzuni tanlang...</option>
          {topics.map((t) => <option key={t._id} value={t._id}>{getTopicName(t)}</option>)}
        </select>
        {selectedTopic && (
          <Button onClick={() => { setEditQuestion(null); setShowForm(true); }} variant="primary" size="sm">
            + Savol qo'shish
          </Button>
        )}
      </div>

      {(showForm || editQuestion) && selectedTopic && (
        <QuestionForm topicId={selectedTopic._id} initial={editQuestion}
          onSave={async (d) => {
            try {
              if (editQuestion) await updateQuestionApi(editQuestion._id, d);
              else await createQuestionApi({ ...d, topicId: selectedTopic._id });
              setShowForm(false); setEditQuestion(null); onRefresh();
            } catch (e) { alert(e.message); }
          }}
          onCancel={() => { setShowForm(false); setEditQuestion(null); }} />
      )}

      {!selectedTopic ? (
        <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-12 text-center">
          <p className="text-3xl">☝️</p>
          <p className="mt-3 font-bold text-theme">Yuqoridan mavzuni tanlang</p>
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-12 text-center">
          <p className="text-3xl">❓</p>
          <p className="mt-3 font-bold text-theme">Savollar yo'q</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {questions.map((q, idx) => (
            <QuestionCard key={q._id} question={q} number={idx + 1} lang={lang}
              onEdit={() => setEditQuestion(q)}
              onDelete={() => handleDelete(q._id)}
              onToggle={() => handleToggle(q)}
              onRefresh={onRefresh} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── QUESTION CARD ─────────────────────────────────────────── */
function QuestionCard({ question: q, number, lang, onEdit, onDelete, onToggle, onRefresh }) {
  const [imgUploading, setImgUploading] = useState(false);
  const [vidUploading, setVidUploading] = useState(false);
  const [vidProgress, setVidProgress] = useState(0);
  const [ytUrl, setYtUrl] = useState('');
  const [showYt, setShowYt] = useState(false);
  const text = q[`text_${lang}`] || q.text_uz || q.text || '';

  const handleImgUpload = async (file) => {
    setImgUploading(true);
    try { await uploadQuestionImageApi(q._id, file); onRefresh(); }
    catch (e) { alert(e.message); }
    finally { setImgUploading(false); }
  };

  const handleImgDelete = async () => {
    try { await deleteQuestionImageApi(q._id); onRefresh(); } catch (e) { alert(e.message); }
  };

  const handleVidUpload = async (file) => {
    setVidUploading(true); setVidProgress(0);
    try { await uploadQuestionVideoApi(q._id, file, {}, setVidProgress); onRefresh(); }
    catch (e) { alert(e.message); }
    finally { setVidUploading(false); setVidProgress(0); }
  };

  const handleYoutube = async () => {
    if (!ytUrl.trim()) return;
    try { await setYoutubeVideoApi(q._id, ytUrl); onRefresh(); setYtUrl(''); setShowYt(false); }
    catch (e) { alert(e.message); }
  };

  const handleVidDelete = async () => {
    try { await deleteQuestionVideoApi(q._id); onRefresh(); } catch (e) { alert(e.message); }
  };

  const answers = q.answers || q.options || [];

  return (
    <div className="rounded-xl border border-theme bg-surface p-5" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-bold text-theme3">#{number}</span>
            <Badge tone={q.isPublished ? 'success' : 'neutral'}>{q.isPublished ? 'Nashr' : 'Qoralama'}</Badge>
            <Badge tone={q.difficulty === 'easy' ? 'success' : q.difficulty === 'hard' ? 'danger' : 'neutral'}>
              {q.difficulty}
            </Badge>
            {q.isPremium && <Badge tone="warning">Premium</Badge>}
            {q.video?.url && <Badge tone="primary">📹 Video</Badge>}
          </div>

          {/* Question text */}
          <p className="font-medium text-theme">{text}</p>

          {/* Question image */}
          {q.image?.url && (
            <div className="mt-3 flex items-start gap-3">
              <img src={mediaUrl(q.image.url)} alt={q.image.alt_uz || 'Question'} className="h-24 w-32 rounded-lg object-cover border border-theme" />
              <button onClick={handleImgDelete} className="text-xs text-danger-500 hover:underline">🗑 O'chirish</button>
            </div>
          )}

          {/* Answers preview */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {answers.map((a, i) => (
              <div key={i} className={`rounded-lg px-3 py-1.5 text-xs ${a.isCorrect ? 'bg-success-500/10 font-semibold text-success-700' : 'bg-theme2 text-theme2'}`}>
                {['A','B','C','D'][i]}. {a[`text_${lang}`] || a.text_uz || a.text || ''}
                {a.isCorrect && ' ✓'}
              </div>
            ))}
          </div>

          {/* Video info */}
          {q.video?.url && (
            <div className="mt-3 flex items-center gap-2">
              {q.video.videoType === 'youtube' ? (
                <img src={q.video.thumbnail} alt="yt" className="h-12 w-20 rounded object-cover" />
              ) : (
                <span className="text-xs text-theme2">📁 Yuklangan video</span>
              )}
              <button onClick={handleVidDelete} className="text-xs text-danger-500 hover:underline">🗑</button>
            </div>
          )}

          {/* Media upload controls */}
          <div className="mt-4 flex flex-wrap gap-3">
            {/* Image upload */}
            <label className={`flex cursor-pointer items-center gap-1.5 rounded-md border border-theme px-3 py-1.5 text-xs font-medium text-theme2 hover:border-primary-400 hover:text-primary-500 transition-colors ${imgUploading ? 'opacity-50' : ''}`}>
              {imgUploading ? '⏳...' : q.image?.url ? '🔄 Rasm almashtirish' : '📷 Rasm yuklash'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleImgUpload(e.target.files[0])} />
            </label>

            {/* Video upload */}
            {!q.video?.url && (
              <>
                <label className={`flex cursor-pointer items-center gap-1.5 rounded-md border border-theme px-3 py-1.5 text-xs font-medium text-theme2 hover:border-primary-400 hover:text-primary-500 transition-colors ${vidUploading ? 'opacity-50' : ''}`}>
                  {vidUploading ? `⏳ ${vidProgress}%` : '🎬 Video yuklash'}
                  <input type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files[0] && handleVidUpload(e.target.files[0])} />
                </label>
                <button onClick={() => setShowYt(!showYt)} className="rounded-md border border-theme px-3 py-1.5 text-xs font-medium text-theme2 hover:border-red-400 hover:text-red-500 transition-colors">
                  ▶ YouTube URL
                </button>
              </>
            )}
          </div>

          {/* YouTube input */}
          {showYt && (
            <div className="mt-2 flex gap-2">
              <input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="flex-1 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500" />
              <Button onClick={handleYoutube} variant="primary" size="sm">Saqlash</Button>
              <Button onClick={() => setShowYt(false)} variant="ghost" size="sm">Bekor qilish</Button>
            </div>
          )}

          {/* Video progress bar */}
          {vidUploading && vidProgress > 0 && (
            <div className="mt-2 progress-track h-2">
              <div className="progress-fill h-full" style={{ width: `${vidProgress}%` }} />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 shrink-0">
          <Button size="sm" variant="secondary" onClick={onEdit}>Tahrirlash</Button>
          <Button size="sm" variant="secondary" onClick={onToggle}>
            {q.isPublished ? 'Yashirish' : 'Nashr'}
          </Button>
          <Button size="sm" variant="danger" onClick={onDelete}>O'chirish</Button>
        </div>
      </div>
    </div>
  );
}

/* ── QUESTION FORM ─────────────────────────────────────────── */
const EMPTY_ANSWERS = [
  { text_uz: '', text_ru: '', isCorrect: false },
  { text_uz: '', text_ru: '', isCorrect: false },
  { text_uz: '', text_ru: '', isCorrect: false },
  { text_uz: '', text_ru: '', isCorrect: false },
];

function QuestionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    text_uz: initial?.text_uz || '', text_ru: initial?.text_ru || '',
    explanation_uz: initial?.explanation_uz || '', explanation_ru: initial?.explanation_ru || '',
    difficulty: initial?.difficulty || 'medium',
    isPremium: initial?.isPremium || false,
    points: initial?.points || 1,
    category: initial?.category || '',
    youtubeUrl: '',
    answers: initial?.answers
      ? initial.answers.map((a) => ({ text_uz: a.text_uz || '', text_ru: a.text_ru || '', isCorrect: a.isCorrect }))
      : EMPTY_ANSWERS.map((a) => ({ ...a })),
  });

  const setAnswerField = (i, field, val) =>
    setForm((p) => {
      const answers = [...p.answers];
      answers[i] = { ...answers[i], [field]: val };
      return { ...p, answers };
    });

  const setCorrect = (i) =>
    setForm((p) => ({ ...p, answers: p.answers.map((a, idx) => ({ ...a, isCorrect: idx === i })) }));

  const validate = () => {
    if (!form.text_uz.trim() && !form.text_ru.trim()) return 'Kamida bitta tilda savol matni kiriting';
    if (form.answers.some((a) => !a.text_uz.trim() && !a.text_ru.trim())) return 'Barcha 4 ta variant to\'ldirilishi kerak';
    if (!form.answers.some((a) => a.isCorrect)) return 'To\'g\'ri javobni belgilang';
    return null;
  };

  const handleSave = () => {
    const err = validate();
    if (err) { alert(err); return; }
    const payload = { ...form };
    if (!payload.youtubeUrl) delete payload.youtubeUrl;
    onSave(payload);
  };

  return (
    <div className="mb-6 rounded-xl border border-primary-300 bg-primary-500/5 p-6">
      <h3 className="mb-4 font-bold text-theme">{initial ? 'Savolni tahrirlash' : 'Yangi savol'}</h3>
      <div className="flex flex-col gap-5">

        {/* Question text */}
        <div className="grid gap-3 sm:grid-cols-2">
          {[['text_uz','Savol (UZ)','Savol matnini kiriting...'],['text_ru','Вопрос (RU)','Введите текст вопроса...']].map(([k, label, ph]) => (
            <div key={k}>
              <label className="mb-1.5 block text-xs font-semibold text-theme2">{label}</label>
              <textarea rows={3} className="w-full rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
                value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} />
            </div>
          ))}
        </div>

        {/* Answers */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-theme2">
            Variantlar — to'g'ri javob doirasini bosing
          </label>
          <div className="flex flex-col gap-2">
            {form.answers.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <button type="button" onClick={() => setCorrect(i)}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                    a.isCorrect ? 'border-success-500 bg-success-500 text-white' : 'border-theme bg-surface text-theme2 hover:border-success-400'
                  }`}>
                  {['A','B','C','D'][i]}
                </button>
                <input className="flex-1 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
                  value={a.text_uz} onChange={(e) => setAnswerField(i, 'text_uz', e.target.value)} placeholder={`Variant ${['A','B','C','D'][i]} (UZ)`} />
                <input className="flex-1 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
                  value={a.text_ru} onChange={(e) => setAnswerField(i, 'text_ru', e.target.value)} placeholder={`Вариант ${['A','B','C','D'][i]} (RU)`} />
              </div>
            ))}
          </div>
        </div>

        {/* Explanation */}
        <div className="grid gap-3 sm:grid-cols-2">
          {[['explanation_uz','Tushuntirish (UZ)','Nima uchun bu javob to\'g\'ri...'],['explanation_ru','Объяснение (RU)','Почему этот ответ правильный...']].map(([k, label, ph]) => (
            <div key={k}>
              <label className="mb-1.5 block text-xs font-semibold text-theme2">{label}</label>
              <textarea rows={3} className="w-full rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
                value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} />
            </div>
          ))}
        </div>

        {/* YouTube URL for new question */}
        {!initial && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">YouTube video URL (ixtiyoriy)</label>
            <input className="w-full rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form.youtubeUrl} onChange={(e) => setForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
              placeholder="https://youtube.com/watch?v=..." />
          </div>
        )}

        {/* Meta fields */}
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">Qiyinlik</label>
            <select className="rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form.difficulty} onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}>
              <option value="easy">Oson</option>
              <option value="medium">O'rta</option>
              <option value="hard">Qiyin</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">Ball</label>
            <input type="number" min={1} max={5} className="w-20 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form.points} onChange={(e) => setForm((p) => ({ ...p, points: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-theme2">Kategoriya</label>
            <input className="rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500"
              value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} placeholder="road-signs" />
          </div>
          <div className="flex items-end gap-2 pb-1">
            <input type="checkbox" id="isPremium" checked={form.isPremium}
              onChange={(e) => setForm((p) => ({ ...p, isPremium: e.target.checked }))} />
            <label htmlFor="isPremium" className="text-sm font-medium text-theme2">Premium savol</label>
          </div>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleSave} variant="primary" size="sm">
            {initial ? 'O\'zgarishlarni saqlash' : 'Savol qo\'shish'}
          </Button>
          <Button onClick={onCancel} variant="ghost" size="sm">Bekor qilish</Button>
        </div>
      </div>
    </div>
  );
}
