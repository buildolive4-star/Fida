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
  FileText,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Send,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { COURSES, LIVE_CLASSES, STUDY_MATERIALS } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';

/* ============================================================
   SCREEN 8: MY COURSES PAGE
============================================================ */
export const MyCoursesPage: React.FC = () => {
  const { enrolledCourses, navigate } = useApp();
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
            const course = COURSES.find((c) => c.id === enrolled.courseId);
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
  const { route, enrolledCourses, navigate, showToast } = useApp();
  const courseId = route.params?.courseId || 'acfd';
  const course = COURSES.find((c) => c.id === courseId) || COURSES[1];
  const enrollment = enrolledCourses.find((e) => e.courseId === course.id);
  const completedIds = enrollment?.completedLessonIds || [];
  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const percent = Math.round((completedIds.length / Math.max(1, totalLessons)) * 100);

  const [tab, setTab] = useState<'curriculum' | 'materials' | 'assignments' | 'discussion'>(
    'curriculum'
  );
  const [openMod, setOpenMod] = useState(course.modules[0]?.id || '');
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
      { id: `d-${Date.now()}`, author: 'Ananya Verma (You)', time: 'Just now', text: discussionInput },
      ...prev,
    ]);
    setDiscussionInput('');
    showToast('Question posted to course discussion.');
  };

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
            {STUDY_MATERIALS.slice(0, 3).map((mat) => (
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
   SCREEN 10: LESSON VIDEO PLAYER PAGE
============================================================ */
export const LessonVideoPlayerPage: React.FC = () => {
  const { route, enrolledCourses, toggleLessonComplete, navigate, showToast } = useApp();
  const courseId = route.params?.courseId || 'acfd';
  const course = COURSES.find((c) => c.id === courseId) || COURSES[1];
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const currentIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === route.params?.lessonId)
  );
  const lesson = allLessons[currentIdx] || allLessons[0];
  const prevLesson = allLessons[currentIdx - 1];
  const nextLesson = allLessons[currentIdx + 1];

  const enrollment = enrolledCourses.find((e) => e.courseId === course.id);
  const isCompleted = enrollment?.completedLessonIds.includes(lesson.id) || false;

  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(28);
  const [speed, setSpeed] = useState('1.0x');

  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPlaying]);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Lesson Video Player" />

      {/* Interactive Simulated Video Player */}
      <div className="relative bg-[#110D0F] aspect-video max-h-[340px] w-full overflow-hidden">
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

          <div className="flex items-center justify-center">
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
          <button
            type="button"
            onClick={() => showToast(`Downloading ${lesson.notesFilename}...`)}
            className="py-3 px-4 rounded-xl bg-white border border-[#A50050]/25 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/50 transition"
          >
            <Download className="w-4 h-4" />
            Download Notes
          </button>

          <button
            type="button"
            onClick={() => {
              toggleLessonComplete(course.id, lesson.id);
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
   SCREEN 11: LIVE CLASSES PAGE (WITH INTERACTIVE LIVE CLASSROOM)
============================================================ */
export const LiveClassesPage: React.FC = () => {
  const { remindedClassIds, toggleClassReminder, showToast } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'live' | 'recorded'>('live');
  const [joinedClassId, setJoinedClassId] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [chatMsg, setChatMsg] = useState('');
  const [chatLog, setChatLog] = useState([
    { sender: 'Prof. Priya Sharma', text: 'Welcome everyone! Keep your muslin drape & pins ready.' },
    { sender: 'Neha S.', text: 'Good morning Ma’am! Can we see the shoulder pleat pin angle again?' },
  ]);

  const joinedClass = LIVE_CLASSES.find((c) => c.id === joinedClassId);
  const filtered = LIVE_CLASSES.filter((c) => c.status === tab);

  if (joinedClass) {
    return (
      <div className="min-h-[82vh] bg-[#141012] text-white flex flex-col">
        <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#FF5B9E] uppercase tracking-wider">
              Live Studio Session · {joinedClass.attendees} Watching
            </p>
            <h1 className="text-sm font-semibold truncate">{joinedClass.title}</h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setJoinedClassId(null);
              showToast('You left the live studio session.');
            }}
            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold flex items-center gap-1 shrink-0"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            Leave
          </button>
        </div>

        <div className="relative aspect-video max-h-[300px] bg-black overflow-hidden">
          <SafeImage
            src={joinedClass.thumbnail}
            alt={joinedClass.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs">
            Presenting: <span className="font-semibold text-[#F8DDEB]">{joinedClass.faculty}</span>
          </div>
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMicOn(!micOn)}
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                micOn ? 'bg-white text-black' : 'bg-white/20 text-white'
              }`}
              aria-label="Toggle microphone"
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setCamOn(!camOn)}
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                camOn ? 'bg-white text-black' : 'bg-white/20 text-white'
              }`}
              aria-label="Toggle camera"
            >
              {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Live Classroom Chat */}
        <div className="flex-1 flex flex-col p-4">
          <p className="text-xs font-semibold text-white/70 mb-2 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[#D4A017]" />
            Live Atelier Chat
          </p>
          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-56 pr-1">
            {chatLog.map((c, idx) => (
              <div key={idx} className="bg-white/10 rounded-xl px-3 py-2 text-xs">
                <span className="font-bold text-[#F8DDEB]">{c.sender}: </span>
                <span className="text-white/90">{c.text}</span>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatMsg.trim()) return;
              setChatLog((prev) => [...prev, { sender: 'Ananya Verma (You)', text: chatMsg }]);
              setChatMsg('');
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={chatMsg}
              onChange={(e) => setChatMsg(e.target.value)}
              placeholder="Ask a doubt in live class..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#D4A017]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
            >
              Send
            </button>
          </form>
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
        {filtered.map((cls) => {
          const isReminded = remindedClassIds.includes(cls.id);
          return (
            <article
              key={cls.id}
              className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
            >
              <div className="relative h-40 bg-[#181818]">
                <SafeImage src={cls.thumbnail} alt={cls.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute top-3 left-3">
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

                {cls.status === 'live' && (
                  <button
                    type="button"
                    onClick={() => setJoinedClassId(cls.id)}
                    className="px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shadow-sm shrink-0"
                  >
                    Join Class
                  </button>
                )}

                {cls.status === 'upcoming' && (
                  <button
                    type="button"
                    onClick={() => toggleClassReminder(cls.id)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition ${
                      isReminded
                        ? 'bg-[#F9E4EF] text-[#A50050]'
                        : 'bg-[#A50050] text-white'
                    }`}
                  >
                    {isReminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                    {isReminded ? 'Reminder Set' : 'Set Reminder'}
                  </button>
                )}

                {cls.status === 'recorded' && (
                  <button
                    type="button"
                    onClick={() => setJoinedClassId(cls.id)}
                    className="px-4 py-2.5 rounded-xl bg-[#181818] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    Watch Recording
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
