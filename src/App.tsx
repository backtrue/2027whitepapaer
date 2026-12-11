import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  Layers3,
  LockKeyhole,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import type {
  PublicQuiz,
  Receipt,
  Statistics,
  SubmissionInput,
  Distribution,
  DifficultyRating,
} from "../shared/types";
import { Brand, CompassArt, Matrix } from "./components";
import { createShareCard, downloadBlob } from "./share";
import {
  HomeRolePreview,
  RoleDetail,
  RoleIndex,
  RoleMissing,
  ResultRoleSummary,
} from "./RolePages";
import {
  isAdvancedTopic,
  isArchivedScoring,
  resultScopeNote,
  isFullMatrixQuiz,
  supportsFullMatrix,
} from "../shared/screening";
import { getResultRole, levelTitle, resolveRoleRoute } from "./roles";
import { QuestionPrompt } from "./QuestionPrompt";
import { ResearchNotice } from "./ResearchNotice";
import { AnswerReview } from "./AnswerReview";
import {
  FRAMEWORK_LINE,
  isSharePath,
  WHITEPAPER_BUTTON,
  whitepaperUrl,
} from "../shared/links";
import {
  personalResultPath,
  personalResultUrl,
  sharePersonalResult,
} from "./result-sharing";
import { SharedResult } from "./SharedResult";
import { ResearchPage } from "./ResearchPage";
import { DRAFT_KEY, parseQuizDraft, type QuizDraft } from "./quiz-draft";
import { createQuestionNavigationGuard } from "./quiz-navigation";
import { AnalyticsConsent } from "./AnalyticsConsent";

const RESULT_KEY = "marketing-quiz-result";
function readSession<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function storeSession(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 當次頁面記憶體繼續保留答案 */
  }
}
function removeSession(key: string) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* 保留當次頁面流程 */
  }
}
async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, init);
  } catch {
    throw new Error("連線暫時中斷，答案已保留，請重試提交");
  }
  let value: unknown;
  try {
    value = await r.json();
  } catch {
    throw new Error("服務連線待恢復，答案已保留，請稍後重試");
  }
  if (!r.ok)
    throw new Error((value as { error?: string }).error ?? "請稍後重試");
  return value as T;
}
export function App() {
  const [path, setPath] = useState(location.pathname),
    [quiz, setQuiz] = useState<PublicQuiz | null>(null),
    [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(() =>
    readSession(RESULT_KEY),
  );
  const roleRoute = resolveRoleRoute(path);
  const needsQuiz =
    !["/admin", "/research", "/research/"].includes(path) &&
    !isSharePath(path) &&
    roleRoute === null;
  useEffect(() => {
    if (
      path === "/result" &&
      (!receipt ||
        (quiz &&
          (receipt.result.version_id !== quiz.version_id ||
            receipt.result.rules_version !== quiz.rules_version)))
    ) {
      history.replaceState(null, "", "/");
      setPath("/");
    }
  }, [path, receipt, quiz]);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (needsQuiz)
      requestJson<PublicQuiz>("/api/quiz")
        .then(setQuiz)
        .catch((e) => setError(e.message));
  }, [needsQuiz]);
  const navigate = (to: string) => {
    history.pushState(null, "", to);
    setPath(to);
    window.scrollTo({ top: 0 });
  };
  const finish = (r: Receipt) => {
    storeSession(RESULT_KEY, r);
    removeSession(DRAFT_KEY);
    setReceipt(r);
    navigate("/result");
  };
  const start = () => {
    setReceipt(null);
    removeSession(RESULT_KEY);
    navigate("/quiz");
  };
  const savedDraft = quiz ? parseQuizDraft(readSession(DRAFT_KEY), quiz) : null;
  const restart = () => {
    if (
      savedDraft &&
      !window.confirm("重新開始會清除目前進度，從第 1 題作答。確定重新開始？")
    )
      return;
    removeSession(DRAFT_KEY);
    start();
  };
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          if (isSharePath(path)) {
            event.preventDefault();
            const main = document.getElementById("main");
            main?.focus();
            main?.scrollIntoView();
          }
        }}
      >
        跳至主要內容
      </a>
      <header className="site-header">
        <Brand />
        <nav aria-label="主要導覽">
          <a href="/roles" className="role-nav">
            角色圖鑑
          </a>
          {path === "/" ? (
            <>
              <a href="#about">測驗內容</a>
              <a href="#research">研究說明</a>
            </>
          ) : (
            <a href="/">回到首頁</a>
          )}
        </nav>
      </header>
      {roleRoute ? (
        roleRoute.kind === "index" ? (
          <RoleIndex />
        ) : roleRoute.kind === "detail" ? (
          <RoleDetail role={roleRoute.role} />
        ) : (
          <RoleMissing />
        )
      ) : isSharePath(path) ? (
        <SharedResult key={path} />
      ) : path === "/research" || path === "/research/" ? (
        <ResearchPage />
      ) : path === "/admin" ? (
        <Admin />
      ) : path === "/quiz" ? (
        quiz ? (
          <Quiz key={quiz.version_id} quiz={quiz} finish={finish} />
        ) : (
          <Loading error={error} />
        )
      ) : path === "/result" && !quiz ? (
        <Loading error={error} />
      ) : path === "/result" &&
        receipt &&
        receipt.result.version_id === quiz?.version_id &&
        receipt.result.rules_version === quiz?.rules_version ? (
        <Result receipt={receipt} restart={restart} />
      ) : (
        <Home
          start={start}
          restart={restart}
          draft={savedDraft}
          ready={!!quiz}
          error={error}
          quiz={quiz}
        />
      )}
      <footer className="site-footer">
        <span>2027 行銷人才職能研究</span>

        <a href="/roles" className="footer-role-link">
          角色圖鑑
        </a>
        <a href="/research">研究說明</a>
        <a href={whitepaperUrl("footer", "footer")}>白皮書</a>
        <a href="/admin">研究後台</a>
        <AnalyticsConsent path={path} />
      </footer>
    </>
  );
}
function Loading({ error }: { error: string }) {
  return (
    <main id="main" className="narrow empty">
      <h1>{error || "正在準備測驗"}</h1>
      {error && (
        <button className="primary" onClick={() => location.reload()}>
          重新連線
        </button>
      )}
    </main>
  );
}
function Home({
  start,
  restart,
  draft,
  ready,
  error,
  quiz,
}: {
  start: () => void;
  restart: () => void;
  draft: QuizDraft | null;
  ready: boolean;
  error: string;
  quiz: PublicQuiz | null;
}) {
  return (
    <main id="main">
      <section className="hero">
        <div className="hero-copy">
          <div className="year-line">
            <span>2027</span>
            <i />
            行銷人的下一步
          </div>
          <h1>
            你的行銷實力，
            <br />
            下一步走向哪裡？
          </h1>
          <p className="hero-intro">
            從行銷專業到 AI 工作能力
            <br />
            透過雙軸測驗，看見自己的成長方向
          </p>
          <button
            className="primary hero-button"
            disabled={!ready}
            onClick={start}
          >
            {ready
              ? draft
                ? "繼續作答"
                : "開始測驗"
              : error
                ? "測驗準備中"
                : "正在載入測驗"}
            <ArrowRight size={21} />
          </button>
          {draft && quiz && (
            <div className="draft-resume">
              <p>
                已回答 {Object.keys(draft.selected).length} /{" "}
                {quiz.questions.length} 題，繼續第 {draft.index + 1} 題
              </p>
              <button className="text-button" onClick={restart}>
                重新開始
              </button>
            </div>
          )}
          <div className="hero-meta">
            <span>
              <Clock3 size={16} />
              預計 5 到 8 分鐘
            </span>
            <span>
              <ShieldCheck size={16} />
              匿名作答
            </span>
            {quiz && <span>{quiz.questions.length} 題</span>}
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
              <button className="text-button" onClick={() => location.reload()}>
                重新連線
              </button>
            </p>
          )}
          <p className="time-note">
            開始前請先閱讀<a href="#research">匿名測試資料告知</a>
          </p>
        </div>
        <div className="hero-art">
          <CompassArt />
          <div className="art-note">
            <span className="axis-m">M 行銷專業</span>
            <span className="axis-a">A AI 工作能力</span>
          </div>
        </div>
      </section>
      <section className="intro-band" aria-label="測驗說明">
        <Sparkles size={21} />
        <p>
          探索你的行銷戰力
          <span>
            {quiz && isFullMatrixQuiz(quiz)
              ? "探索 M0～M4、A1～A4，找到你的行銷戰力角色"
              : "完整角色圖鑑收錄 20 種組合"}
          </span>
        </p>
      </section>
      <HomeRolePreview />
      <section className="content-section" id="about">
        <div className="section-heading">
          <span className="section-symbol">
            <Layers3 size={26} />
          </span>
          <div>
            <h2>兩個面向，分別看見自己</h2>
            <p>行銷專業與 AI 工作能力各自累積，結果分開呈現</p>
          </div>
        </div>
        <div className="axis-panels">
          <article className="axis-panel marketing">
            <span className="axis-letter">M</span>
            <div>
              <h3>行銷專業</h3>
              <p>透過情境題，探索管理運營、操作技能、財務知識與數據分析</p>
              <span className="pill">
                {quiz
                  ? quiz.questions.filter((q) => q.axis === "M").length +
                    " 道情境題"
                  : "正在準備題目"}
              </span>
            </div>
          </article>
          <article className="axis-panel ai">
            <span className="axis-letter">A</span>
            <div>
              <h3>AI 工作能力</h3>
              <p>
                從交辦驗收到方法整理、系統建構與實際部署，分開記錄判斷與自評經驗
              </p>
              <span className="pill">
                {quiz
                  ? quiz.questions.filter((q) => q.axis === "A").length +
                    " 道情境與經驗題"
                  : "正在準備題目"}
              </span>
            </div>
          </article>
        </div>
        <div className="background-note">
          <CheckCircle2 size={20} />
          <p>
            最後填寫 3 道背景題：職務、年資、產業
            <br />
            <span>
              題目提供「不知道」或「無相關經驗」選項，請依實際情況作答
            </span>
          </p>
        </div>
      </section>
      <section className="research-section" id="research">
        <div className="research-icon">
          <ShieldCheck size={38} strokeWidth={1.3} />
        </div>
        <div>
          <h2>讓每一份作答，累積研究的線索</h2>
          <p>
            正式版本將累積匿名樣本，供《2027
            行銷人才職能白皮書》分析，協助理解參與者的行銷專業與 AI 工作能力分布
          </p>
          <p>{FRAMEWORK_LINE}</p>
          <p>
            <a href={whitepaperUrl("home", "home")}>看白皮書</a>
          </p>
          <ResearchNotice />
          <p>研究結論將揭露招募管道與樣本限制，以有效完成樣本為分母</p>
          <p className="research-limit">
            結果為初步測驗定位，實際職能與職級需另行評估
          </p>
        </div>
      </section>
    </main>
  );
}
export function Quiz({
  quiz,
  finish,
}: {
  quiz: PublicQuiz;
  finish: (receipt: Receipt) => void;
}) {
  const [draft, setDraft] = useState<QuizDraft>(() => {
    return (
      parseQuizDraft(readSession(DRAFT_KEY), quiz) ?? {
        version_id: quiz.version_id,
        submission_id: crypto.randomUUID(),
        selected: {},
        index: 0,
      }
    );
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const navigationGuard = useRef(createQuestionNavigationGuard());
  const submitting = useRef(false);
  const [moving, setMoving] = useState(false);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (navigationTimer.current !== null)
        clearTimeout(navigationTimer.current);
    },
    [],
  );
  const releaseAfterSettling = () => {
    setMoving(true);
    if (navigationTimer.current !== null) clearTimeout(navigationTimer.current);
    navigationTimer.current = setTimeout(
      () => setMoving(false),
      navigationGuard.current.remainingMs() + 1,
    );
  };
  useEffect(() => {
    storeSession(DRAFT_KEY, draft);
  }, [draft]);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [draft.index]);
  const q = quiz.questions[draft.index],
    count = quiz.questions.filter((q) => draft.selected[q.question_id]).length;
  const stage =
    q.axis === "M" ? "行銷專業" : q.axis === "A" ? "AI 工作能力" : "背景資料";
  const moveTo = (index: number) => {
    if (navigationGuard.current.isBlocked() || submitting.current) return;
    navigationGuard.current.begin();
    releaseAfterSettling();
    setDraft((d) => ({ ...d, index }));
    setError("");
  };
  const submit = async () => {
    if (submitting.current) return;
    const missing = quiz.questions.findIndex(
      (q) => !draft.selected[q.question_id],
    );
    if (missing >= 0) {
      setDraft((d) => ({ ...d, index: missing }));
      setError("請完成這一題，再提交測驗");
      return;
    }
    submitting.current = true;
    storeSession(DRAFT_KEY, draft);
    setBusy(true);
    setError("");
    const input: SubmissionInput = {
      submission_id: draft.submission_id,
      version_id: quiz.version_id,
      answers: quiz.questions.map((q) => ({
        question_id: q.question_id,
        option_id: draft.selected[q.question_id],
      })),
    };
    try {
      finish(
        await requestJson<Receipt>("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "答案已保留，請重試提交");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  return (
    <main
      id="main"
      className="quiz-main"
      onPointerDownCapture={(event) => {
        if (navigationGuard.current.blockActivation()) {
          releaseAfterSettling();
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onClickCapture={(event) => {
        if (navigationGuard.current.blockActivation(event.detail)) {
          releaseAfterSettling();
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <div className="quiz-progress">
        <div className="stage-list" aria-label="測驗階段">
          {["行銷專業", "AI 工作能力", "背景資料"].map((s, i) => (
            <span key={s} className={s === stage ? "current" : ""}>
              <span>{i + 1}</span>
              {s}
              {i < 2 && <ChevronRight size={15} />}
            </span>
          ))}
        </div>
        <div className="progress-caption">
          <span>{stage}</span>
          <strong>
            {draft.index + 1}
            <span> / {quiz.questions.length} 題</span>
          </strong>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="完成進度"
          aria-valuemin={0}
          aria-valuemax={quiz.questions.length}
          aria-valuenow={count}
        >
          <span
            style={{ width: `${(count / quiz.questions.length) * 100}%` }}
          />
        </div>
      </div>
      {draft.index === 0 && <ResearchNotice />}
      <section className="question-panel" aria-busy={moving}>
        <div className="question-meta">
          <span className={`question-kind ${q.axis === "A" ? "purple" : ""}`}>
            {q.type === "self_report"
              ? "工作經驗自評"
              : q.type === "background"
                ? "背景資料"
                : "情境判斷"}
          </span>
          <span>
            {isAdvancedTopic(q.level_tag) && !supportsFullMatrix(quiz)
              ? "高階參考題"
              : "情境題"}
          </span>
        </div>
        <QuestionPrompt prompt={q.prompt} titleRef={title} />
        <p className="question-hint">
          {q.type === "self_report"
            ? "請依實際工作經驗選擇，經驗自評將獨立記錄"
            : q.type === "background"
              ? "請選擇較接近的項目"
              : "請選擇一個答案，也可以選擇「不知道」"}
        </p>
        <fieldset key={q.question_id} disabled={busy || moving}>
          <legend className="sr-only">{q.prompt}</legend>
          <div className="options">
            {q.options.map((o, i) => (
              <label
                key={o.option_id}
                className={`option ${draft.selected[q.question_id] === o.option_id ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  name={q.question_id}
                  value={o.option_id}
                  checked={draft.selected[q.question_id] === o.option_id}
                  onChange={() => {
                    if (
                      navigationGuard.current.isBlocked() ||
                      submitting.current
                    )
                      return;
                    setDraft((d) =>
                      d.index !== draft.index
                        ? d
                        : {
                            ...d,
                            selected: {
                              ...d.selected,
                              [q.question_id]: o.option_id,
                            },
                          },
                    );
                    setError("");
                  }}
                />
                <span className="option-letter" aria-hidden="true">
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{o.text}</span>
                <span className="option-check" aria-hidden="true">
                  {draft.selected[q.question_id] === o.option_id && (
                    <Check size={17} />
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <div role="alert" className="error-box">
            {error}
          </div>
        )}
        <div className="question-actions">
          <button
            className="back-button"
            disabled={draft.index === 0 || busy || moving}
            onClick={() => moveTo(draft.index - 1)}
          >
            <ArrowLeft size={18} />
            上一題
          </button>
          {draft.index < quiz.questions.length - 1 ? (
            <button
              className="primary"
              disabled={!draft.selected[q.question_id] || busy || moving}
              onClick={() => moveTo(draft.index + 1)}
            >
              下一題
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy || moving || count !== quiz.questions.length}
              onClick={submit}
            >
              {busy ? "正在保存結果" : error ? "重試提交" : "提交並查看結果"}
              <ArrowRight size={18} />
            </button>
          )}
        </div>
      </section>
      <p className="quiz-footnote">
        依照實際情況回答，每一題都能返回修改
        <br />
        {quiz.version_id}　／　{quiz.rules_version}
      </p>
    </main>
  );
}
export function DifficultyFeedback({ receipt }: { receipt: Receipt }) {
  const sessionKey = `marketing-quiz-difficulty-${receipt.submission_id}`;
  const [feedback, setFeedback] = useState<
    DifficultyRating | "dismissed" | null
  >(() => readSession(sessionKey));
  const [open, setOpen] = useState(() => !feedback);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dismiss = () => {
    storeSession(sessionKey, "dismissed");
    setFeedback("dismissed");
    setOpen(false);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!rating || busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await requestJson<DifficultyRating>(
        `/api/submissions/${encodeURIComponent(receipt.submission_id)}/difficulty`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            version_id: receipt.result.version_id,
            completed_at: receipt.completed_at,
            rating,
          }),
        },
      );
      storeSession(sessionKey, saved);
      setFeedback(saved);
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="difficulty-panel" aria-labelledby="difficulty-title">
      <h2 id="difficulty-title">這次的題目有多難？</h2>
      {feedback && feedback !== "dismissed" ? (
        <p role="status">難度回饋已記錄，謝謝你的 {feedback.rating} 星評分</p>
      ) : open ? (
        <>
          <p>從簡單到困難，請給這次測驗 1～5 顆星</p>
          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <legend className="sr-only">題目難度評分</legend>
              <div className="difficulty-stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="difficulty"
                      value={value}
                      checked={rating === value}
                      onChange={() => setRating(value)}
                      aria-label={`${value} 星${value === 1 ? "，最簡單" : value === 5 ? "，最困難" : ""}`}
                      required
                    />
                    <Star
                      size={36}
                      fill={rating >= value ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
              <div className="difficulty-scale">
                <span>1 星 最簡單</span>
                <span>5 星 最困難</span>
              </div>
            </fieldset>
            <p className="difficulty-selection" aria-live="polite">
              {rating ? `已選擇 ${rating} 顆星` : "請選擇星數"}
            </p>
            <p className="difficulty-note">
              自由填答，回饋會和本次匿名作答一起保存
            </p>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="difficulty-actions">
              <button
                type="button"
                className="text-button"
                onClick={dismiss}
                disabled={busy}
              >
                稍後再填
              </button>
              <button className="primary" disabled={!rating || busy}>
                {busy ? "記錄中" : "送出評分"}
              </button>
            </div>
          </form>
        </>
      ) : (
        <button className="text-button" onClick={() => setOpen(true)}>
          回饋題目難度
        </button>
      )}
    </section>
  );
}

export function Result({
  receipt,
  restart,
}: {
  receipt: Receipt;
  restart: () => void;
}) {
  const { result } = receipt;
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const card = async () => {
    setBusy(true);
    setMessage("");
    try {
      downloadBlob(
        await createShareCard(result),
        "2027-行銷人戰力測驗-結果圖卡.png",
      );
      setMessage("結果圖卡已產生");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const sharePath = personalResultPath(result);
  const share = async () => {
    try {
      const shared = await sharePersonalResult(result, location.origin);
      if (shared.method === "clipboard") setMessage("個人結果連結已複製");
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setMessage(
          `個人結果連結：${personalResultUrl(result, location.origin)}`,
        );
    }
  };
  return (
    <main id="main" className="result-main">
      <section className="result-heading">
        <div className="success-mark">
          <Check size={30} />
        </div>
        <p>
          {isFullMatrixQuiz(result) &&
          receipt.review?.length === 20 &&
          receipt.review.every((q) => q.is_correct)
            ? "20 題全答對！"
            : "測驗已完成"}
        </p>
        <h1>看見你的雙軸戰力</h1>
        <p className="result-intro">{resultScopeNote(result)}</p>
        {receipt.review?.length ? (
          <a className="secondary review-jump" href="#answer-review">
            查看 {receipt.review.length} 題正解與解析
            <ArrowRight size={18} />
          </a>
        ) : null}
      </section>
      <ResultRoleSummary result={result} />
      <section
        className="whitepaper-cta"
        aria-labelledby="whitepaper-cta-title"
      >
        <div>
          <h2 id="whitepaper-cta-title">想知道你這一格在團隊裡怎麼發揮？</h2>
          <p>白皮書用同一套雙軸，講完整的八章。</p>
        </div>
        <a
          className="primary"
          href={whitepaperUrl("result", getResultRole(result)?.code)}
        >
          {WHITEPAPER_BUTTON}
          <ArrowRight size={18} />
        </a>
      </section>
      <div className="result-axes">
        {(["M", "A"] as const).map((axis) => (
          <article
            className={`result-axis ${axis === "A" ? "ai" : ""}`}
            key={axis}
          >
            <div className="result-axis-title">
              <span className="axis-letter">{axis}</span>
              <h2>{axis === "M" ? "行銷專業" : "AI 工作能力"}</h2>
            </div>
            <h3>
              {result[axis].level
                ? levelTitle(result[axis].level)
                : result[axis].label}
            </h3>
            <p>{result[axis].description}</p>
            <div className="score-evidence">
              <span>{result[axis].stages ? "判級情境題" : "客觀情境題"}</span>
              <strong>
                {result[axis].objective.correct} /{" "}
                {result[axis].objective.total} 題答對
              </strong>
            </div>
            {!result[axis].stages && result[axis].self_report.total > 0 && (
              <p className="self-report-note">
                另記錄 {result[axis].self_report.total}{" "}
                道經驗自評，自評內容由填答者提供
              </p>
            )}
            {result[axis].advanced && (
              <p className="self-report-note">
                {result[axis].stages
                  ? isFullMatrixQuiz(result)
                    ? "高階情境題答對 "
                    : "高階參考情境題答對 "
                  : "其中高階情境題答對 "}
                {result[axis].advanced.correct} / {result[axis].advanced.total}{" "}
                題
                {!result[axis].stages &&
                  result[axis].advanced.self_report_count > 0 &&
                  `，另有 ${result[axis].advanced.self_report_count} 題高階經驗自評`}
                {isFullMatrixQuiz(result)
                  ? "，已計入本次角色定位"
                  : "。高階題供學習參考"}
              </p>
            )}
            {result[axis].stages && (
              <div className="stage-results">
                <h4>各階答題表現</h4>
                {result[axis].stages.map((stage, index, stages) => {
                  const priorPassed = stages
                    .slice(0, index)
                    .every((s) => s.passed);
                  return (
                    <section className="stage-result" key={stage.code}>
                      <div className="stage-result-heading">
                        <strong>{levelTitle(stage.code)}</strong>
                        <span>
                          {stage.passed
                            ? priorPassed
                              ? "通過"
                              : "本階達標，前階待補強"
                            : "待補強"}
                        </span>
                      </div>
                      <p>
                        答對 {stage.correct}／{stage.total} 題，通過條件為{" "}
                        {stage.required}／{stage.total} 題
                      </p>
                      {stage.review.length > 0 && (
                        <details>
                          <summary>
                            回顧 {stage.review.length} 道待加強的情境
                          </summary>
                          {stage.review.map((q) => (
                            <div className="stage-review" key={q.question_id}>
                              <strong>
                                第 {q.display_order} 題・{q.competency_tag}
                              </strong>
                              <p>{q.prompt.replace(/^【測試題】/, "")}</p>
                            </div>
                          ))}
                        </details>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
            <div className="next-step">
              <strong>下一步</strong>
              <p>{result[axis].next}</p>
            </div>
          </article>
        ))}
      </div>
      {result.A.self_report.responses && (
        <section className="result-experience">
          <h2>你填寫的 AI 工作經驗</h2>
          <p>
            以下記錄你實際參與的工作，自評經驗獨立呈現。上方級別依各階情境題表現逐階推定
          </p>
          {result.A.self_report.responses.map((response) => (
            <article key={response.question_id}>
              <h3>{response.prompt.split("\n\n").at(-1)}</h3>
              <p>{response.answer}</p>
            </article>
          ))}
        </section>
      )}
      {receipt.review?.length ? <AnswerReview items={receipt.review} /> : null}
      <section className="result-matrix">
        <div>
          <h2>你的雙軸位置</h2>
          <p>
            {isFullMatrixQuiz(result)
              ? "20 種行銷戰力組合，兩個面向各自展現你的特色"
              : "完整矩陣共 20 格。線上可推定 6 格，其餘組合須以實務證據確認"}
          </p>
          {result.position ? (
            <p className="position-label">
              能力組合：{levelTitle(result.position.M)} ×{" "}
              {levelTitle(result.position.A)}
            </p>
          ) : (
            <div className="unpositioned">
              <h3>本次結果另列於矩陣之外</h3>
              <p>
                M：
                {result.M.level ? levelTitle(result.M.level) : result.M.label}
                <br />
                A：
                {result.A.level ? levelTitle(result.A.level) : result.A.label}
              </p>
              <p>兩軸皆符合起點條件時，才會標示矩陣位置</p>
            </div>
          )}
        </div>
        <Matrix result={result} />
      </section>
      <section className="share-section">
        <h2>把這次探索留下來</h2>
        <p>分享你的角色與雙軸定位，也能下載圖卡留存</p>
        <div className="share-actions">
          <button className="primary" disabled={busy} onClick={card}>
            <Download size={18} />
            {busy ? "正在產生圖卡" : "下載結果圖卡"}
          </button>
          <button className="secondary" onClick={share}>
            <Share2 size={18} />
            分享我的結果
          </button>
          <a
            className="secondary"
            href={whitepaperUrl("result", getResultRole(result)?.code)}
          >
            {WHITEPAPER_BUTTON}
          </a>
        </div>
        <a
          className="personal-result-link"
          href={sharePath}
          target="_blank"
          rel="noopener noreferrer"
        >
          預覽個人結果分享頁
        </a>
        <p role="status" className="status-text">
          {message}
        </p>
        <button className="text-button" onClick={restart}>
          重新作答
        </button>
      </section>
      <DifficultyFeedback key={receipt.submission_id} receipt={receipt} />
      <p className="result-disclaimer">
        本結果依本次作答產生，實際職能、職級與認證需搭配工作成果評估
        <br />
        題庫 {result.version_id}　／　評分 {result.rules_version}
      </p>
    </main>
  );
}
const names: Record<string, string> = {
  below_minimum: "未達",
  undetermined: "未能判定",
};
function Dist({ data, total }: { data: Distribution; total: number }) {
  return (
    <div className="distribution">
      {Object.entries(data).map(([name, count]) => (
        <div key={name}>
          <span>{names[name] ?? name}</span>
          <div className="bar-track">
            <span style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
          </div>
          <strong>{count}</strong>
        </div>
      ))}
    </div>
  );
}
export function GoogleAdminLogin({
  error = "",
  checking = false,
}: { error?: string; checking?: boolean } = {}) {
  return (
    <main id="main" className="admin-login">
      <div className="lock-icon">
        <LockKeyhole size={30} />
      </div>
      <h1>研究統計後台</h1>
      <p>使用已授權的 Google 帳號登入</p>
      {checking ? (
        <p role="status">正在確認登入狀態</p>
      ) : (
        <a className="primary" href="/api/auth/google/start">
          使用 Google 登入
          <ArrowRight size={18} />
        </a>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </main>
  );
}
function Admin() {
  const [user, setUser] = useState<{ email: string } | null>(null),
    [checking, setChecking] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [versions, setVersions] = useState<
      {
        version_id: string;
        rules_version: string;
        status: string;
        development: number;
      }[]
    >([]),
    [version, setVersion] = useState(""),
    [stats, setStats] = useState<Statistics | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const session = await fetch("/api/auth/session");
        if (session.status === 401 || session.status === 403) {
          const reason = new URLSearchParams(location.search).get("login");
          if (active && reason)
            setError(
              reason === "denied"
                ? "請使用已授權的 Google 帳號登入研究後台"
                : "登入驗證未完成，請重新使用 Google 登入",
            );
          return;
        }
        const identity = (await session.json()) as {
          email?: string;
          error?: string;
        };
        if (!session.ok)
          throw new Error(identity.error ?? "Google 登入暫時未完成");
        const vs = await requestJson<typeof versions>("/api/admin/versions");
        if (!active) return;
        setUser({ email: identity.email! });
        setVersions(vs);
        setVersion(
          vs.find((v) => v.status === "development" || v.status === "published")
            ?.version_id ??
            vs[0]?.version_id ??
            "",
        );
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        if (active) setChecking(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!user || !version) return;
    let active = true;
    setBusy(true);
    setStats(null);
    setError("");
    requestJson<Statistics>(
      `/api/admin/statistics?version=${encodeURIComponent(version)}`,
    )
      .then((s) => {
        if (active) setStats(s);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [user, version]);
  const exportData = async () => {
    setError("");
    setBusy(true);
    try {
      const r = await fetch(
        `/api/admin/export.csv?version=${encodeURIComponent(version)}`,
      );
      if (!r.ok) {
        const value = (await r.json()) as { error: string };
        throw new Error(value.error);
      }
      downloadBlob(await r.blob(), `quiz-${version}.csv`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (!user) return <GoogleAdminLogin error={error} checking={checking} />;
  return (
    <main id="main" className="admin-main">
      <div className="admin-heading">
        <div>
          <p className="muted">2027 行銷人才職能研究</p>
          <h1>匿名作答總覽</h1>
        </div>
        <button
          className="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await requestJson("/api/auth/logout", { method: "POST" });
              setUser(null);
              setStats(null);
              setVersions([]);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          登出
        </button>
      </div>
      <div className="admin-controls">
        <label>
          題庫版本
          <select value={version} onChange={(e) => setVersion(e.target.value)}>
            {versions.map((v) => (
              <option key={v.version_id} value={v.version_id}>
                {v.version_id}（
                {v.status === "draft"
                  ? "草稿"
                  : v.development
                    ? "開發測試"
                    : "正式"}
                ）
              </option>
            ))}
          </select>
        </label>
        <button
          className="primary"
          disabled={busy || !stats}
          onClick={exportData}
        >
          <Download size={18} />
          匯出匿名 CSV
        </button>
      </div>
      {error && (
        <p role="alert" className="error-box">
          {error}
        </p>
      )}
      {busy && <p role="status">正在讀取資料</p>}
      {stats && (
        <>
          <div className="test-notice">
            {stats.development ? "匿名作答統計" : "本版本有效完成樣本"}
            ｜評分版本 {stats.rules_version}
          </div>
          <p className="muted">
            {isArchivedScoring(stats)
              ? "歷史開發版，依該版原規則顯示，請與新版分開解讀"
              : resultScopeNote(stats)}
          </p>
          <div className="admin-metrics">
            <div>
              <span>有效完成紀錄</span>
              <strong>{stats.total}</strong>
            </div>
            <div>
              <span>可定位樣本</span>
              <strong>{stats.located}</strong>
            </div>
            <div>
              <span>矩陣外樣本</span>
              <strong>{stats.unpositioned}</strong>
            </div>
          </div>
          <p className="muted">
            分母：本版本 {stats.total} 筆有效完成紀錄；矩陣分布以{" "}
            {stats.located}{" "}
            筆可定位樣本呈現。樣本由測驗參與者提供，研究解讀需搭配招募管道與樣本限制
          </p>
          <div className="admin-distributions">
            <section className="admin-panel">
              <h2>M 行銷專業分布</h2>
              <Dist data={stats.M} total={stats.total} />
            </section>
            <section className="admin-panel">
              <h2>A AI 工作能力分布</h2>
              <Dist data={stats.A} total={stats.total} />
            </section>
          </div>
          <section className="admin-panel">
            <h2>
              {isArchivedScoring(stats)
                ? "歷史版本交叉分布"
                : "線上推定交叉分布"}
            </h2>
            <p>
              可定位樣本 {stats.located} 筆，矩陣外 {stats.unpositioned} 筆
            </p>
            <Matrix counts={stats.matrix} />
          </section>
          {(["role", "experience"] as const).map((id) => (
            <section className="admin-panel" key={id}>
              <h2>{id === "role" ? "職務" : "年資"}與雙軸交叉分析</h2>
              <p>各列以該背景選項的有效完成數為分母</p>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>背景選項</th>
                      <th>完成數</th>
                      {Object.keys(stats.M).map((k) => (
                        <th key={k}>M {names[k] ?? k}</th>
                      ))}
                      {Object.keys(stats.A).map((k) => (
                        <th key={k}>A {names[k] ?? k}</th>
                      ))}
                      <th>可定位</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.background[id].map((c) => (
                      <tr key={c.option_id}>
                        <th scope="row">{c.label}</th>
                        <td>{c.count}</td>
                        {Object.values(c.M).map((v, i) => (
                          <td key={`m${i}`}>{v}</td>
                        ))}
                        {Object.values(c.A).map((v, i) => (
                          <td key={`a${i}`}>{v}</td>
                        ))}
                        <td>{c.located}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details>
                <summary>查看各背景選項的雙軸分布</summary>
                {stats.background[id].map((c) => (
                  <div className="cohort-matrix" key={c.option_id}>
                    <h3>
                      {c.label}（完成 {c.count} 筆，可定位 {c.located} 筆）
                    </h3>
                    <Matrix counts={c.matrix} />
                  </div>
                ))}
              </details>
            </section>
          ))}
          <section className="admin-panel">
            <h2>職務 × 年資完成數</h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>職務</th>
                    <th>年資</th>
                    <th>完成數</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.role_by_experience.map((r, i) => (
                    <tr key={i}>
                      <td>{r.role}</td>
                      <td>{r.experience}</td>
                      <td>{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="admin-panel">
            <h2>逐題作答統計</h2>
            <p>客觀題呈現答對率；經驗自評呈現選項分布，經驗由填答者自述</p>
            <div className="item-statistics">
              {stats.questions.map((q) => (
                <details key={q.question_id}>
                  <summary>
                    <span>
                      {q.question_id}　{q.level_tag}{" "}
                      {isAdvancedTopic(q.level_tag) &&
                        !supportsFullMatrix(stats) &&
                        "高階參考題　"}
                      {q.prompt}
                    </span>
                    <strong>
                      {q.type === "objective"
                        ? q.correct_rate === null
                          ? "待累積樣本"
                          : `${(q.correct_rate * 100).toFixed(1)}% 答對`
                        : "經驗自評"}
                    </strong>
                  </summary>
                  <p>
                    分母 {q.denominator} 筆
                    {q.correct !== null && `，答對 ${q.correct} 筆`}
                  </p>
                  {q.options.map((o) => (
                    <div className="option-stat" key={o.option_id}>
                      <span>{o.text}</span>
                      <strong>{o.count} 筆</strong>
                    </div>
                  ))}
                </details>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
