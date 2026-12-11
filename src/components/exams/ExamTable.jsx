// Exam rows shared by the home page box and the /exams page.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-03-15" → "15 Mar 2027". Plain string work, so server and browser always agree.
export const examDate = (value) => {
  if (!value) return "—";
  const [y, m, d] = value.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

export function ExamTableHead({ className = "" }) {
  return (
    <thead className={`bg-orange-50 text-[10px] sm:text-xs uppercase tracking-wide text-orange-800 ${className}`}>
      <tr>
        <th scope="col" className="px-3 sm:px-4 py-3 text-left font-semibold">Exam</th>
        <th scope="col" className="hidden md:table-cell px-4 py-3 text-left font-semibold w-32">Apply from</th>
        <th scope="col" className="px-2 sm:px-4 py-3 text-left font-semibold w-[84px] sm:w-32">Last date</th>
        <th scope="col" className="px-2 sm:px-4 py-3 text-left font-semibold w-[84px] sm:w-32">Exam date</th>
      </tr>
    </thead>
  );
}

export function ExamRow({ exam, details = false, hidden = false }) {
  return (
    <tr className="border-t border-slate-100 align-top hover:bg-orange-50/40">
      <td className="px-3 sm:px-4 py-3 break-words">
        <p className="text-[13px] sm:text-sm font-semibold text-slate-800 leading-snug">{exam.title}</p>
        {details && exam.description && (
          <p className="mt-1 text-xs text-slate-500 leading-relaxed whitespace-pre-line">{exam.description}</p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{exam.category}</span>
          {exam.officialUrl && (
            <a
              href={exam.officialUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              tabIndex={hidden ? -1 : undefined}
              className="text-[11px] font-semibold text-orange-600 hover:underline"
            >
              Official website ↗
            </a>
          )}
        </div>
      </td>
      <td className="hidden md:table-cell px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{examDate(exam.applicationStartDate)}</td>
      <td className="px-2 sm:px-4 py-3 text-[11px] sm:text-xs font-semibold text-rose-600">{examDate(exam.applicationEndDate)}</td>
      <td className="px-2 sm:px-4 py-3 text-[11px] sm:text-xs text-slate-700">{examDate(exam.examDate)}</td>
    </tr>
  );
}
