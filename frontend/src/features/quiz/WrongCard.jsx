import { mediaUrl } from '../../services/media';

/** One reviewed question: options with the correct and the chosen answer, explanation, video. */
export default function WrongCard({ question: q, number, lang }) {
  const text = q[`text_${lang}`] || q.text_uz || q.text || '';
  const explanation = q[`explanation_${lang}`] || q.explanation_uz || q.explanation || '';
  const options = q.options || q.answers || [];

  return (
    <div className="rounded-xl border border-theme bg-surface p-5" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-100 text-xs font-bold text-danger-700">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-theme">{text}</p>

          {/* Question image */}
          {q.image?.url && (
            <img
              src={mediaUrl(q.image.url)}
              alt={q.image[`alt_${lang}`] || q.image.alt_uz || 'Question'}
              className="mt-3 max-h-48 w-full rounded-xl object-contain border border-theme"
            />
          )}

          {/* Options with correct/wrong highlight */}
          <div className="mt-4 flex flex-col gap-1.5">
            {options.map((opt, idx) => {
              const optText = opt[`text_${lang}`] || opt.text_uz || opt.text || '';
              let cls = 'border border-theme bg-surface2 text-theme2';
              if (idx === q.correctOption) cls = 'border border-success-500 bg-success-500/10 font-semibold text-success-700';
              if (idx === q.selectedOption && idx !== q.correctOption) cls = 'border border-danger-400 bg-danger-500/10 text-danger-600 line-through';
              return (
                <div key={idx} className={`rounded-lg px-4 py-2.5 text-sm ${cls}`}>
                  <span className="mr-2 font-bold">{['A','B','C','D'][idx]}.</span>
                  {optText}
                  {idx === q.correctOption && (
                    <span className="ml-2 text-xs">✓ {lang === 'uz' ? "To'g'ri javob" : 'Верный ответ'}</span>
                  )}
                  {idx === q.selectedOption && idx !== q.correctOption && (
                    <span className="ml-2 text-xs">✗ {lang === 'uz' ? 'Sizning javobingiz' : 'Ваш ответ'}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explanation */}
          {explanation && (
            <div className="mt-4 rounded-xl border border-primary-200 bg-primary-500/5 p-4">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-primary-500">
                {lang === 'uz' ? 'Tushuntirish' : 'Объяснение'}
              </p>
              <p className="text-sm leading-relaxed text-theme2">{explanation}</p>
            </div>
          )}

          {/* Video explanation */}
          {q.video?.url && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-theme3">
                {lang === 'uz' ? '▶ Video tushuntirish' : '▶ Видеообъяснение'}
                {q.video.duration && (
                  <span className="ml-2 font-normal normal-case">
                    ({Math.floor(q.video.duration / 60)} {lang === 'uz' ? 'daqiqa' : 'мин'})
                  </span>
                )}
              </p>
              {q.video.videoType === 'youtube' ? (
                <div className="overflow-hidden rounded-xl" style={{ aspectRatio: '16/9' }}>
                  <iframe
                    src={q.video.url}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={q.video[`title_${lang}`] || q.video.title_uz || 'Video explanation'}
                  />
                </div>
              ) : (
                <video controls className="w-full rounded-xl"
                  src={mediaUrl(q.video.url)} preload="metadata" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
