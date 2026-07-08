export default function Spinner({ fullScreen = false, size = 'md', label = 'Yuklanmoqda' }) {
  const sizeMap = { sm: 'h-5 w-5 border-2', md: 'h-8 w-8 border-[3px]', lg: 'h-12 w-12 border-4' };
  const spinner = (
    <div role="status" aria-label={label}
      className={`animate-spin rounded-full border-border border-t-primary-500 ${sizeMap[size]}`}
    />
  );
  if (!fullScreen) return spinner;
  return (
    <div className="flex min-h-screen items-center justify-center bg-theme">
      {spinner}
    </div>
  );
}
