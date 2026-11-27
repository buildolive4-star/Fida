import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  Pause,
  Play,
  Radio,
  Send,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { WebRTCLiveRoom } from '../components/WebRTCLiveRoom';
import { analyzeMediaUrl } from '../utils/cloudinary';

/* ============================================================
   SCREEN 8: MY COURSES PAGE
============================================================ */
export const MyCoursesPage: React.FC = () => {
  const { courses, enrolledCourses, navigate } = useApp();
  const [tab, setTab] = useState<'all' | 'ongoing' | 'completed'>('all');

  const items = enrolledCourses.filter((e) => (tab === 'all' ? true : e.status === tab));

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <div className="bg-white border-b border-black/[0.06] px-4 pt-4 pb-3 sticky top-0 z-20">
        <h1 className="text-lg font-bold text-[#181818]">My Courses</h1>
        <div className="mt-3 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {(['all', 'ongoing', 'completed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-lg text-xs font-semibold capitalize transition ${
                tab === t
                  ? 'bg-[#A50050] text-white shadow-xs'
                  : 'text-[#555] hover:text-[#181818]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <BookOpen className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No courses in this tab yet</p>
            <button
              type="button"
              onClick={() => navigate('all-courses')}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
            >
              Explore IFDA Courses
            </button>
          </div>
        ) : (
          items.map((enrolled) => {
            const course = courses.find((c) => c.id === enrolled.courseId);
            if (!course) return null;
            const percent = Math.round(
              (enrolled.completedLessonIds.length / Math.max(1, enrolled.totalLessons)) * 100
            );
            const isDone = enrolled.status === 'completed' || percent >= 100;

            return (
              <article
                key={enrolled.courseId}
                className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-44 h-36 sm:h-auto shrink-0 bg-[#F9E4EF]">
                    <SafeImage
                      src={course.image}
                      alt={course.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#666]">
                        <span>Batch: {enrolled.batchCode}</span>
                        <span
                          className={`font-semibold ${
                            isDone ? 'text-emerald-700' : 'text-[#A50050]'
                          }`}
                        >
                          {isDone ? 'Course Completed' : 'Ongoing'}
                        </span>
                      </div>
                      <h2 className="text-[15px] font-bold text-[#181818] mt-1">{course.name}</h2>
                      <p className="text-xs text-[#555] mt-0.5">Faculty: {course.faculty.name}</p>

                      {/* Magenta Progress Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                          <span className="font-medium text-[#444]">
                            Completed Lessons: {enrolled.completedLessonIds.length}/
                            {enrolled.totalLessons}
                          </span>
                          <span className="font-bold text-[#A50050]">{percent}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#F8DDEB] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#A50050] transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#666]">{enrolled.nextClassText}</span>
                      <div className="flex items-center gap-2">
                        {isDone && (
                          <button
                            type="button"
                            onClick={() => navigate('certificates')}
                            className="px-3.5 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold flex items-center gap-1"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Certificate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate('course-learning', { courseId: course.id })}
                          className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1 active:scale-95 transition"
                        >
                          <span>{isDone ? 'Review Lessons' : 'Continue Learning'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 9: COURSE LEARNING INTERFACE
============================================================ */
export const CourseLearningPage: React.FC = () => {
  const { route, courses, studyMaterials, profile, enrolledCourses, navigate, showToast } = useApp();
  const courseId = route.params?.courseId || courses[0]?.id || 'acfd';
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const enrollment = course ? enrolledCourses.find((e) => e.courseId === course.id) : undefined;
  const completedIds = enrollment?.completedLessonIds || [];
  const totalLessons = course ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0) : 0;
  const percent = Math.round((completedIds.length / Math.max(1, totalLessons)) * 100);

  const [tab, setTab] = useState<'curriculum' | 'materials' | 'assignments' | 'discussion'>(
    'curriculum'
  );
  const [openMod, setOpenMod] = useState(course?.modules[0]?.id || '');
  const [discussionInput, setDiscussionInput] = useState('');
  const [posts, setPosts] = useState([
    {
      id: 'd1',
      author: 'Riya Kapoor (Batch B2)',
      time: '2 hrs ago',
      text: 'Ma’am, should we use 300 GSM cold-press paper for the watercolor bridal lehenga sheet?',
      reply: 'Prof. Priya Sharma: Yes Riya! 300 GSM holds silk wash gradients cleanly without warping.',
    },
    {
      id: 'd2',
      author: 'Kabir Mehta',
      time: 'Yesterday',
      text: 'Loved the 9-head runway pose breakdown in Module 2. Really improved my shoulder tilt balance.',
    },
  ]);

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discussionInput.trim()) return;
    setPosts((prev) => [
      { id: `d-${Date.now()}`, author: `${profile.name} (You)`, time: 'Just now', text: discussionInput },
      ...prev,
    ]);
    setDiscussionInput('');
    showToast('Question posted to course discussion.');
  };

  if (!course) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Learning Hub" />
        <div className="p-8 text-center text-sm text-[#666]">Course not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title={course.shortCode + ' Learning Hub'} />

      {/* Progress Banner */}
      <div className="bg-white px-4 py-4 border-b border-black/[0.06]">
        <h2 className="text-base font-bold text-[#181818]">{course.name}</h2>
        <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
          <span className="font-medium text-[#555]">
            Course Progress ({completedIds.length}/{totalLessons} Lessons)
          </span>
          <span className="font-bold text-[#A50050]">{percent}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#F8DDEB] mt-1.5 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#A50050] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Learning Tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4EEF1]">
          {(['curriculum', 'materials', 'assignments', 'discussion'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-lg text-[11px] sm:text-xs font-semibold capitalize transition ${
                tab === t ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {tab === 'curriculum' &&
          course.modules.map((mod) => {
            const isOpen = openMod === mod.id;
            return (
              <div
                key={mod.id}
                className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenMod(isOpen ? '' : mod.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#A50050]">
                      Module {mod.number}
                    </p>
                    <p className="text-sm font-bold text-[#181818]">{mod.title}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#A50050]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#666]" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-black/[0.06] divide-y divide-black/[0.05]">
                    {mod.lessons.map((lesson, idx) => {
                      const done = completedIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() =>
                            navigate('lesson-player', {
                              courseId: course.id,
                              lessonId: lesson.id,
                            })
                          }
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF7F9] text-left transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-[#F9E4EF] text-[#A50050]'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <Play className="w-3.5 h-3.5 fill-current" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-[#181818] truncate">
                                Lesson {idx + 1}: {lesson.title}
                              </p>
                              <p className="text-[11px] text-[#666]">{lesson.duration} · Video &amp; Notes</p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#A50050] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

        {tab === 'materials' && (
          <div className="space-y-3">
            {studyMaterials.slice(0, 4).map((mat) => (
              <div
                key={mat.id}
                className="bg-white rounded-2xl p-4 border border-black/[0.06] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#181818] truncate">{mat.title}</p>
                    <p className="text-xs text-[#666]">
                      {mat.fileType} · {mat.pages} Pages · {mat.fileSize}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('pdf-viewer', { materialId: mat.id })}
                  className="px-3.5 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold shrink-0"
                >
                  View PDF
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'assignments' && (
          <div className="space-y-3">
            {[
              {
                title: '9-Head Bridal Couture Croquis Sheet',
                due: 'Due 04 Dec 2026',
                status: 'Pending Submission',
              },
              {
                title: 'Natural & Silk Swatch Identification Board',
                due: 'Submitted 19 Nov 2026',
                status: 'Graded: 94/100',
              },
            ].map((a) => (
              <div
                key={a.title}
                className="bg-white rounded-2xl p-4 border border-black/[0.06] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#181818]">{a.title}</p>
                  <p className="text-xs text-[#666] mt-0.5">
                    {a.due} · <span className="text-[#A50050] font-semibold">{a.status}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => showToast(`Assignment upload dialog ready for "${a.title}".`)}
                  className="px-3.5 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold shrink-0"
                >
                  Upload
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'discussion' && (
          <div className="space-y-3">
            <form onSubmit={handleAddPost} className="bg-white rounded-2xl p-3 border border-black/[0.06] flex gap-2">
              <input
                value={discussionInput}
                onChange={(e) => setDiscussionInput(e.target.value)}
                placeholder="Ask Prof. Priya Sharma or your batchmates..."
                className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-xl bg-[#FAF7F9] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </form>

            {posts.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#181818]">{p.author}</span>
                  <span className="text-[#777]">{p.time}</span>
                </div>
                <p className="text-xs sm:text-sm text-[#333]">{p.text}</p>
                {p.reply && (
                  <div className="p-3 rounded-xl bg-[#F9E4EF]/70 text-xs text-[#181818]">
                    {p.reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 10: LESSON VIDEO PLAYER PAGE (CLOUDINARY / YOUTUBE / ZOOM)
============================================================ */
export const LessonVideoPlayerPage: React.FC = () => {
  const { route, courses, enrolledCourses, toggleLessonComplete, navigate, showToast } = useApp();
  const courseId = route.params?.courseId || courses[0]?.id || 'acfd';
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const allLessons = course ? course.modules.flatMap((m) => m.lessons) : [];
  const currentIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === route.params?.lessonId)
  );
  const lesson = allLessons[currentIdx] || allLessons[0];
  const prevLesson = allLessons[currentIdx - 1];
  const nextLesson = allLessons[currentIdx + 1];

  const enrollment = course ? enrolledCourses.find((e) => e.courseId === course.id) : undefined;
  const isCompleted = lesson ? enrollment?.completedLessonIds.includes(lesson.id) || false : false;

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(28);
  const [speed, setSpeed] = useState('1.0x');

  const media = analyzeMediaUrl(lesson?.videoUrl);
  const hasNotesUrl = Boolean(lesson?.notesUrl && /^https?:\/\//i.test(lesson.notesUrl));

  useEffect(() => {
    if (media || !isPlaying) return;
    const t = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPlaying, media]);

  if (!course || !lesson) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Lesson Video Player" />
        <div className="p-8 text-center text-sm text-[#666]">Lesson not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Lesson Video Player" />

      {/* Media Player Area: Real Cloudinary MP4/WebM, YouTube Embed, Zoom Recording Link, or Studio Preview */}
      <div className="relative bg-[#110D0F] aspect-video max-h-[380px] w-full overflow-hidden">
        {media?.kind === 'direct-video' && (
          <video
            key={media.url}
            src={media.url}
            controls
            playsInline
            poster={course.image}
            className="w-full h-full object-contain bg-black"
          />
        )}

        {media?.kind === 'youtube' && media.embedUrl && (
          <iframe
            key={media.embedUrl}
            src={media.embedUrl}
            title={lesson.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}

        {media && (media.kind === 'zoom' || media.kind === 'external' || media.kind === 'pdf') && (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
            <SafeImage
              src={course.image}
              alt={lesson.title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <div className="relative z-10 max-w-md space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#A50050] text-white flex items-center justify-center mx-auto shadow-lg">
                <Video className="w-7 h-7" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F8DDEB]">
                {media.kind === 'zoom' ? 'Zoom Recorded Lecture' : 'External Recorded Lecture'}
              </p>
              <h2 className="text-base sm:text-lg font-bold leading-snug">{lesson.title}</h2>
              <a
                href={media.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-lg transition"
              >
                <ExternalLink className="w-4 h-4" />
                {media.kind === 'zoom' ? 'Watch Zoom Recording' : 'Open Recorded Video'}
              </a>
            </div>
          </div>
        )}

        {!media && (
          <>
            <SafeImage
              src={course.image}
              alt={lesson.title}
              className={`w-full h-full object-cover transition duration-500 ${
                isPlaying ? 'opacity-65 scale-[1.02]' : 'opacity-45'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40 flex flex-col justify-between p-4 text-white">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F8DDEB]">{course.shortCode} Studio Class</span>
                <button
                  type="button"
                  onClick={() =>
                    setSpeed((s) => (s === '1.0x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1.0x'))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/15 text-[11px] font-mono"
                >
                  {speed}
                </button>
              </div>

              <div className="flex flex-col items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  className="w-16 h-16 rounded-full bg-[#A50050] hover:bg-[#840040] text-white flex items-center justify-center shadow-xl active:scale-95 transition"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-white" />
                  ) : (
                    <Play className="w-7 h-7 fill-white ml-0.5" />
                  )}
                </button>
                <p className="text-[11px] text-white/75">
                  Admin can attach Cloudinary MP4 or Zoom link for this lesson
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  aria-label="Video playback progress"
                  className="w-full accent-[#A50050] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-white/85 tabular-nums">
                  <span>{Math.floor((progress / 100) * 28)}:14</span>
                  <span>{lesson.duration}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Lesson Details & Actions */}
      <div className="px-4 py-5 space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <p className="text-xs font-semibold text-[#A50050]">
            Lesson {currentIdx + 1} of {allLessons.length}
          </p>
          <h1 className="text-lg font-bold text-[#181818] mt-1">{lesson.title}</h1>
          <p className="text-sm text-[#4A4A4A] mt-2 leading-relaxed">{lesson.description}</p>

          <div className="mt-4 pt-3 border-t border-black/[0.06]">
            <p className="text-xs font-semibold text-[#181818] mb-2">Key Topics Covered</p>
            <div className="space-y-1.5">
              {lesson.videoTopics.map((topic) => (
                <div key={topic} className="flex items-center gap-2 text-xs text-[#444]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#A50050] shrink-0" />
                  <span>{topic}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {hasNotesUrl ? (
            <a
              href={lesson.notesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-xl bg-white border border-[#A50050]/25 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/50 transition"
            >
              <Download className="w-4 h-4" />
              Download Notes PDF
            </a>
          ) : (
            <button
              type="button"
              onClick={() => showToast(`Notes ready: ${lesson.notesFilename}`)}
              className="py-3 px-4 rounded-xl bg-white border border-[#A50050]/25 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/50 transition"
            >
              <Download className="w-4 h-4" />
              Download Notes
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              void toggleLessonComplete(course.id, lesson.id);
              showToast(
                isCompleted ? 'Lesson marked incomplete.' : 'Lesson completed! Progress updated.'
              );
            }}
            className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
              isCompleted
                ? 'bg-emerald-600 text-white'
                : 'bg-[#A50050] hover:bg-[#840040] text-white shadow-md shadow-[#A50050]/20'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCompleted ? 'Completed' : 'Mark as Completed'}
          </button>
        </div>

        {/* Prev / Next Navigation */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={!prevLesson}
            onClick={() =>
              prevLesson &&
              navigate('lesson-player', { courseId: course.id, lessonId: prevLesson.id })
            }
            className="py-3 px-3 rounded-xl bg-white border border-black/10 text-xs sm:text-sm font-semibold text-[#181818] disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous Lesson
          </button>
          <button
            type="button"
            disabled={!nextLesson}
            onClick={() =>
              nextLesson &&
              navigate('lesson-player', { courseId: course.id, lessonId: nextLesson.id })
            }
            className="py-3 px-3 rounded-xl bg-[#181818] text-white text-xs sm:text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            Next Lesson
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 11: LIVE CLASSES PAGE (REAL WEBRTC + ZOOM + CLOUDINARY RECORDINGS)
============================================================ */
export const LiveClassesPage: React.FC = () => {
  const {
    liveClasses,
    profile,
    firebaseUser,
    signInWithGoogle,
    remindedClassIds,
    toggleClassReminder,
    showToast,
  } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'live' | 'recorded'>('live');
  const [joinedWebRtcClassId, setJoinedWebRtcClassId] = useState<string | null>(null);
  const [watchingRecordingId, setWatchingRecordingId] = useState<string | null>(null);

  const joinedWebRtcClass = liveClasses.find((c) => c.id === joinedWebRtcClassId);
  const watchingRecording = liveClasses.find((c) => c.id === watchingRecordingId);
  const filtered = liveClasses.filter((c) => c.status === tab);

  const handleJoinWebRtc = async (classId: string) => {
    if (!firebaseUser) {
      const user = await signInWithGoogle();
      if (!user) return;
    }
    setJoinedWebRtcClassId(classId);
  };

  if (joinedWebRtcClass) {
    return (
      <WebRTCLiveRoom
        liveClass={joinedWebRtcClass}
        mode="viewer"
        displayName={profile.name}
        onExit={() => {
          setJoinedWebRtcClassId(null);
          showToast('You left the live WebRTC classroom.');
        }}
      />
    );
  }

  if (watchingRecording) {
    const recMedia = analyzeMediaUrl(watchingRecording.recordingUrl || watchingRecording.zoomLink);
    return (
      <div className="min-h-full bg-[#FAF7F9] pb-10">
        <SubPageHeader
          title="Recorded Lecture"
          onBack={() => setWatchingRecordingId(null)}
        />

        <div className="relative bg-[#110D0F] aspect-video max-h-[420px] w-full overflow-hidden">
          {recMedia?.kind === 'direct-video' && (
            <video
              key={recMedia.url}
              src={recMedia.url}
              controls
              playsInline
              poster={watchingRecording.thumbnail}
              className="w-full h-full object-contain bg-black"
            />
          )}

          {recMedia?.kind === 'youtube' && recMedia.embedUrl && (
            <iframe
              key={recMedia.embedUrl}
              src={recMedia.embedUrl}
              title={watchingRecording.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}

          {recMedia &&
            (recMedia.kind === 'zoom' ||
              recMedia.kind === 'external' ||
              recMedia.kind === 'pdf') && (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
                <SafeImage
                  src={watchingRecording.thumbnail}
                  alt={watchingRecording.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                <div className="relative z-10 max-w-md space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#A50050] text-white flex items-center justify-center mx-auto shadow-lg">
                    <Play className="w-7 h-7 fill-white ml-0.5" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F8DDEB]">
                    {recMedia.kind === 'zoom' ? 'Zoom Cloud Recording' : 'Recorded Lecture Link'}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold leading-snug">
                    {watchingRecording.title}
                  </h2>
                  <a
                    href={recMedia.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-lg transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {recMedia.kind === 'zoom' ? 'Open Zoom Recording' : 'Watch Recording'}
                  </a>
                </div>
              </div>
            )}

          {!recMedia && (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
              <SafeImage
                src={watchingRecording.thumbnail}
                alt={watchingRecording.title}
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <div className="relative z-10 max-w-md space-y-2">
                <Video className="w-10 h-10 text-[#D4A017] mx-auto" />
                <h2 className="text-base font-bold">{watchingRecording.title}</h2>
                <p className="text-xs text-white/80">
                  Recording link has not been attached yet. Faculty/Admin can add a Cloudinary MP4 or
                  Zoom Recording link in Admin Panel → Live Classes.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-5 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2">
            <p className="text-xs font-semibold text-[#A50050]">
              {watchingRecording.faculty} · {watchingRecording.date} · {watchingRecording.duration}
            </p>
            <h1 className="text-lg font-bold text-[#181818]">{watchingRecording.title}</h1>
            <p className="text-sm text-[#4A4A4A] leading-relaxed">
              {watchingRecording.topicSummary}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="Live Classes" />

      <div className="bg-white px-4 py-3 border-b border-black/[0.06]">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {[
            { id: 'live' as const, label: 'Live Now' },
            { id: 'upcoming' as const, label: 'Upcoming' },
            { id: 'recorded' as const, label: 'Recorded' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                tab === t.id ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <Radio className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No {tab} classes right now</p>
            <p className="text-xs text-[#666] mt-1">
              Check other tabs or wait for faculty to publish a new session.
            </p>
          </div>
        ) : (
          filtered.map((cls) => {
            const isReminded = remindedClassIds.includes(cls.id);
            const hasZoom = Boolean(cls.zoomLink && /^https?:\/\//i.test(cls.zoomLink));
            const supportsWebRtc = cls.deliveryMode !== 'zoom';

            return (
              <article
                key={cls.id}
                className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
              >
                <div className="relative h-40 bg-[#181818]">
                  <SafeImage
                    src={cls.thumbnail}
                    alt={cls.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        cls.status === 'live'
                          ? 'bg-red-600 text-white'
                          : cls.status === 'upcoming'
                          ? 'bg-[#A50050] text-white'
                          : 'bg-[#181818]/90 text-white'
                      }`}
                    >
                      {cls.status === 'live'
                        ? 'LIVE NOW'
                        : cls.status === 'upcoming'
                        ? 'UPCOMING'
                        : 'RECORDED'}
                    </span>
                    {cls.status !== 'recorded' && (
                      <span className="px-2 py-1 rounded-md bg-black/60 text-white text-[10px] font-semibold">
                        {cls.deliveryMode === 'zoom' ? 'Zoom' : 'WebRTC Live'}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h2 className="text-sm sm:text-base font-bold leading-snug">{cls.title}</h2>
                    <p className="text-[11px] text-white/85 mt-0.5">
                      Faculty: {cls.faculty} · {cls.date} · {cls.time}
                    </p>
                  </div>
                </div>

                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#444] leading-relaxed">{cls.topicSummary}</p>
                    <p className="text-[11px] text-[#777] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#A50050]" />
                      {cls.attendees} students · {cls.duration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {cls.status === 'live' && supportsWebRtc && (
                      <button
                        type="button"
                        onClick={() => void handleJoinWebRtc(cls.id)}
                        className="px-4 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        Join Live Class
                      </button>
                    )}

                    {cls.status !== 'recorded' && hasZoom && (
                      <a
                        href={cls.zoomLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Join via Zoom
                      </a>
                    )}

                    {cls.status === 'upcoming' && (
                      <button
                        type="button"
                        onClick={() => toggleClassReminder(cls.id)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                          isReminded
                            ? 'bg-[#F9E4EF] text-[#A50050]'
                            : 'bg-[#A50050] text-white'
                        }`}
                      >
                        {isReminded ? (
                          <BellRing className="w-3.5 h-3.5" />
                        ) : (
                          <Bell className="w-3.5 h-3.5" />
                        )}
                        {isReminded ? 'Reminder Set' : 'Set Reminder'}
                      </button>
                    )}

                    {cls.status === 'recorded' && (
                      <button
                        type="button"
                        onClick={() => setWatchingRecordingId(cls.id)}
                        className="px-4 py-2.5 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        Watch Recording
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
