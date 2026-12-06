import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileText,
  RotateCcw,
  Search,
  Trophy,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SubPageHeader } from '../components/AppChrome';
import { StudyMaterialItem } from '../types/app';
import {
  SIX_MONTH_CURRICULUM,
  SIX_MONTH_SYLLABUS_ID,
  SIX_MONTH_SYLLABUS_MATERIAL,
} from '../data/sixMonthCurriculum';

const MATERIAL_CATEGORIES = [
  'All',
  'Fashion Design',
  'Textile Design',
  'Pattern Making',
  'Garment Construction',
  'Fashion Illustration',
] as const;

/* ============================================================
   SCREEN 12: STUDY MATERIALS PAGE
============================================================ */
export const StudyMaterialsPage: React.FC = () => {
  const { studyMaterials, navigate, bookmarkedMaterialIds, toggleMaterialBookmark } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof MATERIAL_CATEGORIES)[number]>('All');

  const allMaterials = useMemo(() => {
    const hasOfficial = studyMaterials.some((m) => m.id === SIX_MONTH_SYLLABUS_ID);
    return hasOfficial ? studyMaterials : [SIX_MONTH_SYLLABUS_MATERIAL, ...studyMaterials];
  }, [studyMaterials]);

  const filtered = useMemo(() => {
    return allMaterials.filter((mat) => {
      const catMatch = category === 'All' || mat.category === category;
      const q = search.trim().toLowerCase();
      const qMatch =
        !q || mat.title.toLowerCase().includes(q) || mat.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [allMaterials, search, category]);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="Study Materials" />

      <div className="px-4 py-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, PDFs, workbooks..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm focus:outline-none focus:border-[#A50050]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {MATERIAL_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                category === c
                  ? 'bg-[#A50050] text-white'
                  : 'bg-white text-[#444] border border-black/10'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
              <FileText className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">No study materials published yet</p>
              <p className="text-xs text-[#666] mt-1">
                PDFs and notes uploaded by IFDA Admin will appear here live.
              </p>
            </div>
          ) : (
            filtered.map((mat) => {
            const bookmarked = bookmarkedMaterialIds.includes(mat.id);
            return (
              <article
                key={mat.id}
                className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#F9E4EF] text-[#A50050] flex flex-col items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                    <span className="text-[9px] font-bold mt-0.5">{mat.fileType}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#A50050]">{mat.category}</p>
                    <h2 className="text-sm font-bold text-[#181818] truncate">{mat.title}</h2>
                    <p className="text-xs text-[#666] mt-0.5 tabular-nums">
                      {mat.pages} Pages · {mat.fileSize} · {mat.author}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleMaterialBookmark(mat.id)}
                    aria-label="Bookmark study material"
                    className="w-9 h-9 rounded-xl border border-black/10 flex items-center justify-center text-[#A50050] hover:bg-[#F9E4EF]/60"
                  >
                    {bookmarked ? (
                      <BookmarkCheck className="w-4 h-4 fill-[#A50050]" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('pdf-viewer', { materialId: mat.id })}
                    className="px-3.5 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold"
                  >
                    View PDF
                  </button>
                </div>
              </article>
            );
          })
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 13: PDF VIEWER PAGE
============================================================ */
export const PdfViewerPage: React.FC = () => {
  const {
    route,
    courses,
    studyMaterials,
    bookmarkedMaterialIds,
    toggleMaterialBookmark,
    showToast,
  } = useApp();
  const allMaterials = useMemo(() => {
    const hasOfficial = studyMaterials.some((m) => m.id === SIX_MONTH_SYLLABUS_ID);
    return hasOfficial ? studyMaterials : [SIX_MONTH_SYLLABUS_MATERIAL, ...studyMaterials];
  }, [studyMaterials]);

  const courseSyllabusMaterial = useMemo<StudyMaterialItem | null>(() => {
    const targetCourseId = route.params?.courseId;
    if (!targetCourseId) return null;
    const found = courses.find((c) => c.id === targetCourseId);
    if (!found || !found.syllabusPdfUrl?.trim()) return null;
    const pdfTitle =
      found.syllabusPdfTitle?.trim() || `${found.name} — Official Syllabus PDF`;
    return {
      id: `course-pdf-${found.id}`,
      title: pdfTitle,
      category: 'Fashion Design',
      fileType: 'PDF',
      pages: Math.max(1, found.modules?.length || 1),
      fileSize: found.duration,
      fileName: `${found.name.replace(/[^a-zA-Z0-9]+/g, '_')}_Syllabus.pdf`,
      pdfUrl: found.syllabusPdfUrl.trim(),
      updatedAt: 'Official Syllabus',
      author: found.faculty?.name || 'IFDA Academic Board',
      previewSections: [
        {
          heading: `${found.name} (${found.duration})`,
          body: found.description || 'Official IFDA course curriculum handbook.',
        },
        ...(found.modules || []).map((m) => ({
          heading: `Module ${m.number}: ${m.title}`,
          body:
            m.lessons.length > 0
              ? m.lessons.map((l) => l.title).join(' · ')
              : 'Detailed curriculum covered in the attached syllabus PDF above.',
        })),
      ],
    };
  }, [courses, route.params?.courseId]);

  const mat =
    courseSyllabusMaterial ||
    allMaterials.find((m) => m.id === route.params?.materialId) ||
    allMaterials[0];
  const [zoom, setZoom] = useState(100);

  if (!mat) {
    return (
      <div className="min-h-full bg-[#EFEAED]">
        <SubPageHeader title="PDF Reader" />
        <div className="p-8 text-center text-sm text-[#666]">Study material not found.</div>
      </div>
    );
  }

  const bookmarked = bookmarkedMaterialIds.includes(mat.id);
  const hasExternalPdf = Boolean(mat.pdfUrl && /^https?:\/\//i.test(mat.pdfUrl));
  const hasDownloadablePdf = Boolean(mat.pdfUrl && (/^https?:\/\//i.test(mat.pdfUrl) || mat.pdfUrl.startsWith('./') || mat.pdfUrl.startsWith('/')));
  const isOfficialSixMonth = mat.id === SIX_MONTH_SYLLABUS_ID;

  return (
    <div className="min-h-full bg-[#EFEAED] pb-10">
      <SubPageHeader
        title="PDF Reader"
        rightAction={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleMaterialBookmark(mat.id)}
              aria-label="Bookmark PDF"
              className="w-10 h-10 flex items-center justify-center rounded-xl text-[#A50050] hover:bg-[#F9E4EF]"
            >
              {bookmarked ? (
                <BookmarkCheck className="w-5 h-5 fill-[#A50050]" />
              ) : (
                <Bookmark className="w-5 h-5" />
              )}
            </button>
            {hasDownloadablePdf ? (
              <a
                href={mat.pdfUrl}
                download={mat.fileName}
                target={hasExternalPdf ? '_blank' : undefined}
                rel={hasExternalPdf ? 'noopener noreferrer' : undefined}
                aria-label="Open or Download PDF"
                className="w-10 h-10 flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]"
              >
                <Download className="w-5 h-5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => showToast(`Saved ${mat.fileName} (${mat.fileSize}) to device.`)}
                aria-label="Download PDF"
                className="w-10 h-10 flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]"
              >
                <Download className="w-5 h-5" />
              </button>
            )}
          </div>
        }
      />

      {/* File Meta Toolbar */}
      <div className="bg-white border-b border-black/[0.06] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <p className="font-semibold text-[#181818] truncate">{mat.fileName}</p>
          <p className="text-[#666] tabular-nums">
            {mat.pages} Pages · {mat.fileSize} · Updated {mat.updatedAt}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(85, z - 10))}
            className="w-8 h-8 rounded-lg border border-black/10 flex items-center justify-center"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-[11px] w-10 text-center tabular-nums">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(125, z + 10))}
            className="w-8 h-8 rounded-lg border border-black/10 flex items-center justify-center"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rendered Document Sheet + Live Cloudinary PDF Embed */}
      <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
        {hasExternalPdf && (
          <div className="bg-white rounded-2xl shadow-md border border-black/[0.07] overflow-hidden">
            <div className="px-4 py-3 bg-[#181818] text-white flex items-center justify-between gap-2">
              <span className="text-xs font-semibold truncate">Live Cloud PDF Document</span>
              <a
                href={mat.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open / Download PDF
              </a>
            </div>
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
                mat.pdfUrl || ''
              )}`}
              title={mat.title}
              className="w-full h-[520px] border-0 bg-white"
            />
          </div>
        )}

        <div
          className="bg-white rounded-2xl shadow-md border border-black/[0.07] p-6 sm:p-8 space-y-6 transition-all"
          style={{ fontSize: `${zoom}%` }}
        >
          <div className="border-b-2 border-[#A50050] pb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-widest uppercase text-[#A50050]">
                IFDA – Institute of Fashion Design &amp; Art
              </p>
              <h1 className="text-xl font-bold text-[#181818] mt-1">{mat.title}</h1>
              <p className="text-xs text-[#666] mt-1">
                Compiled by {mat.author} · Category: {mat.category}
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#666] shrink-0">Page 1 / {mat.pages}</span>
          </div>

          {isOfficialSixMonth ? (
            <div className="space-y-3.5">
              {SIX_MONTH_CURRICULUM.map((mod) => (
                <section
                  key={mod.id}
                  className={`rounded-xl p-4 border ${
                    mod.id === 'practical-assessment'
                      ? 'bg-[#FFFBF0] border-[#D4A017]/40'
                      : 'bg-[#FAF7F9] border-[#A50050]/12'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        mod.id === 'practical-assessment'
                          ? 'bg-[#181418] text-[#F0D27A]'
                          : 'bg-[#A50050] text-white'
                      }`}
                    >
                      {mod.tag}
                    </span>
                    <h2 className="text-sm font-bold text-[#181818]">{mod.title}</h2>
                  </div>
                  <p className="text-[0.86em] text-[#4A4A4A] mb-2">{mod.summary}</p>
                  <ul className="space-y-1">
                    {mod.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2 text-[0.84em] text-[#2F2F2F]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#A50050] shrink-0 mt-0.5" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            mat.previewSections.map((sec) => (
              <section key={sec.heading} className="space-y-1.5">
                <h2 className="text-sm font-bold text-[#A50050]">{sec.heading}</h2>
                <p className="text-[0.9em] text-[#333] leading-relaxed">{sec.body}</p>
              </section>
            ))
          )}

          <div className="pt-4 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#666]">IFDA Student Study Handbook • Academic Year 2026–27</p>
            {hasDownloadablePdf ? (
              <a
                href={mat.pdfUrl}
                download={mat.fileName}
                target={hasExternalPdf ? '_blank' : undefined}
                rel={hasExternalPdf ? 'noopener noreferrer' : undefined}
                className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Download Full PDF
              </a>
            ) : (
              <button
                type="button"
                onClick={() => showToast(`Downloaded full ${mat.pages}-page PDF (${mat.fileName}).`)}
                className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download Full PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 14: ONLINE TESTS PAGE
============================================================ */
export const OnlineTestsPage: React.FC = () => {
  const { onlineTests, navigate, examResults, showToast } = useApp();
  const [tab, setTab] = useState<'available' | 'upcoming' | 'completed'>('available');

  const tests = onlineTests.map((t) => {
    const res = examResults.find((r) => r.testId === t.id);
    if (res && t.status === 'available') {
      return { ...t, result: res };
    }
    return { ...t, result: res };
  });

  const filtered = tests.filter((t) => {
    if (tab === 'completed') return t.status === 'completed' || Boolean(t.result);
    if (tab === 'available') return t.status === 'available';
    return t.status === 'upcoming';
  });

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="Online Tests & Exams" />

      <div className="bg-white px-4 py-3 border-b border-black/[0.06]">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {(['available', 'upcoming', 'completed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-lg text-xs font-semibold capitalize transition ${
                tab === t ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <ClipboardCheck className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No online tests in this section</p>
            <p className="text-xs text-[#666] mt-1">
              Quizzes and exams published by IFDA Admin will appear here live.
            </p>
          </div>
        ) : (
          filtered.map((test) => (
          <article
            key={test.id}
            className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#A50050]">{test.courseName}</p>
                <h2 className="text-[15px] font-bold text-[#181818] mt-0.5">{test.title}</h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/[0.05] text-xs tabular-nums">
              <div>
                <p className="text-[#777]">Questions</p>
                <p className="font-bold text-[#181818]">{test.questionsCount}</p>
              </div>
              <div>
                <p className="text-[#777]">Duration</p>
                <p className="font-bold text-[#181818]">{test.durationMinutes} Min</p>
              </div>
              <div>
                <p className="text-[#777]">Passing</p>
                <p className="font-bold text-[#181818]">{test.passingPercent}%</p>
              </div>
            </div>

            {test.result && tab === 'completed' ? (
              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                  Score: {test.result.percentage}% ({test.result.passed ? 'Passed' : 'Failed'})
                </span>
                <button
                  type="button"
                  onClick={() => navigate('exam-result', { testId: test.id })}
                  className="px-4 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold"
                >
                  View Scorecard
                </button>
              </div>
            ) : test.status === 'upcoming' ? (
              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-[#666]">{test.scheduledDate}</span>
                <button
                  type="button"
                  onClick={() => showToast(`Exam reminder enabled for ${test.title}.`)}
                  className="px-4 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold"
                >
                  Remind Me
                </button>
              </div>
            ) : (
              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-[#666]">Instant Auto-Evaluation</span>
                <button
                  type="button"
                  onClick={() => navigate('exam-interface', { testId: test.id })}
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shadow-sm"
                >
                  Start Test
                </button>
              </div>
            )}
          </article>
        ))
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 15: EXAM INTERFACE (LIVE TIMER + MCQ NAVIGATION)
============================================================ */
export const ExamInterfacePage: React.FC = () => {
  const { route, onlineTests, saveExamResult, navigate } = useApp();
  const test = onlineTests.find((t) => t.id === route.params?.testId) || onlineTests[0];
  const questions =
    test && test.questions.length > 0 ? test.questions : onlineTests[0]?.questions || [];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState((test?.durationMinutes || 20) * 60);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentQ = questions[currentIdx];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (!test || !currentQ) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Online Exam" />
        <div className="p-8 text-center text-sm text-[#666]">
          No questions available for this test yet.
        </div>
      </div>
    );
  }

  const handleSubmitTest = async () => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    questions.forEach((q) => {
      const picked = answers[q.id];
      if (picked === undefined) {
        unanswered++;
      } else if (picked === q.correctIndex) {
        correct++;
      } else {
        wrong++;
      }
    });

    const totalMarks = questions.length * 10;
    const marksObtained = correct * 10;
    const percentage = Math.round((correct / Math.max(1, questions.length)) * 100);

    await saveExamResult({
      testId: test.id,
      testTitle: test.title,
      totalQuestions: questions.length,
      correctAnswers: correct,
      wrongAnswers: wrong,
      unanswered,
      marksObtained,
      totalMarks,
      percentage,
      passed: percentage >= test.passingPercent,
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      selectedAnswers: answers,
    });

    navigate('exam-result', { testId: test.id });
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader
        title={test.title}
        rightAction={
          <div className="px-3 py-1.5 rounded-lg bg-[#F9E4EF] text-[#A50050] font-mono text-xs font-bold flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {mins}:{secs}
          </div>
        }
      />

      <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
        {/* Question Number Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {questions.map((q, idx) => {
            const answered = answers[q.id] !== undefined;
            const current = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-9 h-9 rounded-xl text-xs font-bold shrink-0 tabular-nums transition ${
                  current
                    ? 'bg-[#A50050] text-white shadow-sm'
                    : answered
                    ? 'bg-[#F9E4EF] text-[#A50050] border border-[#A50050]/30'
                    : 'bg-white text-[#555] border border-black/10'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-2xl p-5 border border-black/[0.06] shadow-xs space-y-4">
          <div className="flex items-center justify-between text-xs text-[#666]">
            <span className="font-semibold text-[#A50050]">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span>10 Marks</span>
          </div>

          <h2 className="text-base font-bold text-[#181818] leading-snug">{currentQ.question}</h2>

          <div className="space-y-2.5 pt-1">
            {currentQ.options.map((opt, idx) => {
              const selected = answers[currentQ.id] === idx;
              const letter = ['A', 'B', 'C', 'D'][idx];
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                  className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3 transition ${
                    selected
                      ? 'border-[#A50050] bg-[#F9E4EF]/70 text-[#181818]'
                      : 'border-black/10 bg-white hover:border-[#A50050]/35 text-[#333]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      selected ? 'bg-[#A50050] text-white' : 'bg-[#F4EEF1] text-[#555]'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm font-medium">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="px-4 py-3 rounded-xl bg-white border border-black/10 text-xs sm:text-sm font-semibold text-[#181818] disabled:opacity-40 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="px-6 py-3 rounded-xl bg-[#A50050] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitTest}
              className="px-6 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-md"
            >
              Submit Test
            </button>
          )}
        </div>

        {currentIdx < questions.length - 1 && (
          <button
            type="button"
            onClick={handleSubmitTest}
            className="w-full py-2.5 text-xs font-semibold text-[#A50050] hover:underline"
          >
            Finish &amp; Submit Exam Early ({Object.keys(answers).length}/{questions.length} Answered)
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 16: EXAM RESULT SCREEN
============================================================ */
export const ExamResultPage: React.FC = () => {
  const { route, examResults, navigate } = useApp();
  const testId = route.params?.testId || examResults[0]?.testId || 'test-1';
  const result = examResults.find((r) => r.testId === testId) || examResults[0];

  if (!result) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm">No exam result available yet.</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Exam Result" onBack={() => navigate('online-tests')} />

      <div className="px-4 py-6 max-w-lg mx-auto space-y-5">
        <div className="bg-white rounded-3xl p-6 text-center border border-black/[0.06] shadow-sm">
          <div
            className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-3 ${
              result.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
            }`}
          >
            {result.passed ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
          </div>

          <p className="text-xs font-semibold uppercase tracking-wider text-[#A50050]">
            {result.passed ? 'Congratulations • Passed' : 'Keep Practicing • Needs Review'}
          </p>
          <h1 className="text-3xl font-extrabold text-[#181818] mt-1 tabular-nums">
            {result.percentage}%
          </h1>
          <p className="text-sm font-medium text-[#555] mt-1">{result.testTitle}</p>

          <div className="mt-5 grid grid-cols-2 gap-3 text-left tabular-nums">
            <div className="p-3 rounded-xl bg-[#FAF7F9]">
              <p className="text-[11px] text-[#666]">Total Questions</p>
              <p className="text-base font-bold text-[#181818]">{result.totalQuestions}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF7F9]">
              <p className="text-[11px] text-[#666]">Marks Obtained</p>
              <p className="text-base font-bold text-[#A50050]">
                {result.marksObtained} / {result.totalMarks}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70">
              <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Correct Answers
              </p>
              <p className="text-base font-bold text-emerald-800">{result.correctAnswers}</p>
            </div>
            <div className="p-3 rounded-xl bg-red-50/70">
              <p className="text-[11px] text-red-700 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> Wrong / Skipped
              </p>
              <p className="text-base font-bold text-red-800">
                {result.wrongAnswers + result.unanswered}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => navigate('exam-interface', { testId: result.testId })}
              className="flex-1 py-3 rounded-xl bg-[#F9E4EF] text-[#A50050] text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Test
            </button>
            <button
              type="button"
              onClick={() => navigate('online-tests')}
              className="flex-1 py-3 rounded-xl bg-[#A50050] text-white text-sm font-semibold"
            >
              Back to Online Tests
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
