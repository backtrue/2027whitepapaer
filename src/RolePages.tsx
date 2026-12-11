import { useEffect, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, Layers3 } from "lucide-react";
import { rolePortraitUrl, rolePortraitRegion } from "./role-portrait";
import type { QuizResult } from "../shared/types";
import { ROLE_WHITEPAPER_LINK, whitepaperUrl } from "../shared/links";
import {
  marketingStages,
  roles,
  rolePath,
  getResultRole,
  type MarketingRole,
  type SkillStage,
} from "./roles";

export function RolePortrait({
  role,
  large = false,
}: {
  role: MarketingRole;
  large?: boolean;
}) {
  const region = rolePortraitRegion(role),
    edge = Math.max(region.width, region.height);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [retry, setRetry] = useState(0);
  const sourceUrl = rolePortraitUrl(role);
  const imageUrl = retry ? `${sourceUrl}?retry=${retry}` : sourceUrl;
  return (
    <div
      className={`role-portrait${large ? " role-portrait-large" : ""}`}
      aria-busy={loadState === "loading"}
    >
      <img
        key={retry}
        className="role-portrait-art"
        src={imageUrl}
        alt={`${role.name}角色插畫`}
        role="img"
        aria-label={`${role.name}角色插畫`}
        width={region.width}
        height={region.height}
        decoding="async"
        loading={large ? "eager" : "lazy"}
        onLoad={() => setLoadState("ready")}
        onError={() => setLoadState("error")}
        style={{
          opacity: loadState === "ready" ? 1 : 0,
          width: `${(region.width / edge) * 100}%`,
          height: `${(region.height / edge) * 100}%`,
        }}
      />
      {loadState !== "ready" && (
        <div className="portrait-message">
          <span role="status">
            {loadState === "error" ? "插畫載入中斷" : "插畫載入中"}
          </span>
          {loadState === "error" && (
            <button
              type="button"
              onClick={() => {
                setLoadState("loading");
                setRetry((n) => n + 1);
              }}
            >
              重新載入
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export function RoleCard({ role }: { role: MarketingRole }) {
  return (
    <div className="role-card-wrap">
      <a
        className="role-card"
        href={rolePath(role)}
        aria-label={`${role.name}，${role.M} × ${role.A}，查看角色與技能`}
      >
        <RolePortrait role={role} />
        <div className="role-card-copy">
          <p className="role-card-code">
            {role.M} × {role.A}
          </p>
          <h3>{role.name}</h3>
          <p className="role-card-axis">{role.aiStages.at(-1)!.label}</p>
          <span className="role-card-link">
            查看角色與技能
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
      </a>
      <a className="role-whitepaper" href={whitepaperUrl("roles", role.code)}>
        {ROLE_WHITEPAPER_LINK}
      </a>
    </div>
  );
}
export function HomeRolePreview() {
  return (
    <section
      className="content-section home-role-preview"
      aria-labelledby="home-roles-heading"
    >
      <div className="home-role-heading">
        <div>
          <h2 id="home-roles-heading">先認識 20 個行銷角色</h2>
          <p>看看行銷專業與 AI 工作能力，會搭配出什麼角色</p>
        </div>
        <a className="home-role-catalogue" href="/roles">
          查看完整角色圖鑑
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
      <div className="home-role-grid">
        {roles.map((role) => (
          <a
            className="home-role-card"
            href={rolePath(role)}
            key={role.code}
            aria-label={`${role.name}，${role.M} × ${role.A}，查看角色與技能`}
          >
            <RolePortrait role={role} />
            <div className="home-role-copy">
              <h3>{role.name}</h3>
              <p>
                {role.M} × {role.A}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
export function RoleIndex() {
  useEffect(() => {
    document.title = "行銷角色圖鑑｜2027 行銷人戰力測驗";
  }, []);
  return (
    <main id="main" className="role-index">
      <section className="role-index-heading">
        <span className="role-heading-icon">
          <Layers3 size={26} />
        </span>
        <h1>行銷角色圖鑑</h1>
        <p>
          20 種雙軸組合，各自有不同的工作重點
          <br />
          從角色形象開始，看看行銷專業與 AI 工作能力如何搭配
        </p>
      </section>
      {marketingStages.map((stage) => {
        const group = roles.filter((role) => role.M === stage.code);
        return (
          <section
            className="role-family"
            key={stage.code}
            aria-labelledby={`family-${stage.code}`}
            style={{ "--role-accent": group[0].accent } as CSSProperties}
          >
            <div className="role-family-heading">
              <span>{stage.code}</span>
              <div>
                <h2 id={`family-${stage.code}`}>{group[0].family}</h2>
                <p>{stage.label}的四種 AI 工作組合</p>
              </div>
            </div>
            <div className="role-grid">
              {group.map((role) => (
                <RoleCard key={role.code} role={role} />
              ))}
            </div>
          </section>
        );
      })}
      <div className="role-index-action">
        <p>想看看這次的測試定位？</p>
        <a className="primary" href="/">
          前往測驗首頁
          <ArrowRight size={18} />
        </a>
      </div>
    </main>
  );
}
export function ResultRoleLink({ result }: { result: QuizResult }) {
  const role = getResultRole(result);
  return role ? (
    <a className="result-role-link" href={rolePath(role)}>
      認識你的測試角色：{role.name}
      <ArrowRight size={17} aria-hidden="true" />
    </a>
  ) : null;
}
export function ResultRoleSummary({ result }: { result: QuizResult }) {
  const role = getResultRole(result);
  return role ? (
    <section
      className="result-character"
      aria-labelledby="result-character-name"
    >
      <div className="result-character-copy">
        <p>這次的測試角色</p>
        <h2 id="result-character-name">{role.name}</h2>
        <p className="result-character-code">
          {role.M} × {role.A}
        </p>
        <ResultRoleLink result={result} />
      </div>
      <RolePortrait role={role} />
    </section>
  ) : null;
}
function SkillList({
  stage,
  inherited = false,
}: {
  stage: SkillStage;
  inherited?: boolean;
}) {
  const Heading = inherited ? "h5" : "h4";
  return (
    <ul className="role-skill-list">
      {stage.skills.map((skill) => (
        <li key={skill.title}>
          <Heading>{skill.title}</Heading>
          <p>{skill.detail}</p>
        </li>
      ))}
    </ul>
  );
}
function SkillAxis({
  axis,
  stages,
}: {
  axis: "M" | "A";
  stages: SkillStage[];
}) {
  const current = stages.at(-1)!,
    previous = stages.slice(0, -1);
  return (
    <section
      className={`role-skill-axis${axis === "A" ? " role-skill-ai" : ""}`}
      aria-labelledby={`skill-${axis}`}
    >
      <div className="role-skill-heading">
        <span>{axis}</span>
        <div>
          <h3 id={`skill-${axis}`}>
            {axis === "M" ? "行銷專業" : "AI 工作能力"}
          </h3>
          <p>
            {current.code}｜{current.label}
          </p>
        </div>
      </div>
      <SkillList stage={current} />
      {previous.length > 0 && (
        <details className="role-inherited">
          <summary>
            前階段累積的基礎技能（
            {previous.reduce((n, stage) => n + stage.skills.length, 0)} 項）
          </summary>
          {previous.map((stage) => (
            <section key={stage.code}>
              <h4>
                {stage.code}｜{stage.label}
              </h4>
              <SkillList stage={stage} inherited />
            </section>
          ))}
        </details>
      )}
    </section>
  );
}
export function RoleDetail({ role }: { role: MarketingRole }) {
  useEffect(() => {
    document.title = `${role.name}（${role.code}）｜行銷角色圖鑑`;
  }, [role.code, role.name]);
  const related = roles.filter(
    (candidate) => candidate.M === role.M && candidate.code !== role.code,
  );
  return (
    <main id="main" className="role-detail">
      <nav className="role-breadcrumb" aria-label="角色頁導覽">
        <a href="/roles">
          <ArrowLeft size={15} />
          角色圖鑑
        </a>
        <ChevronRight size={14} />
        <span>{role.name}</span>
      </nav>
      <section
        className="role-detail-hero"
        style={{ "--role-accent": role.accent } as CSSProperties}
      >
        <div className="role-detail-copy">
          <p className="role-family-label">{role.family}</p>
          <p className="role-detail-code">
            {role.M} × {role.A}
          </p>
          <h1>{role.name}</h1>
          <p className="role-summary">{role.summary}</p>
        </div>
        <RolePortrait role={role} large />
      </section>
      <section className="role-skills-intro">
        <h2>這個角色所需的技能</h2>
        <p>
          行銷專業說明工作範圍與判斷，AI
          工作能力說明如何運用工具完成工作。以下列出本階段的重點，前階段基礎技能可展開閱讀
        </p>
      </section>
      <div className="role-skill-columns">
        <SkillAxis axis="M" stages={role.marketingStages} />
        <SkillAxis axis="A" stages={role.aiStages} />
      </div>
      <section className="role-related">
        <div className="role-related-heading">
          <h2>同一工作範圍的其他組合</h2>
          <a href="/roles">
            查看完整圖鑑
            <ArrowRight size={16} />
          </a>
        </div>
        <div className="role-related-grid">
          {related.map((candidate) => (
            <RoleCard key={candidate.code} role={candidate} />
          ))}
        </div>
      </section>
      <div className="role-detail-actions">
        <a className="secondary" href="/roles">
          <ArrowLeft size={17} />
          返回角色圖鑑
        </a>
        <a className="secondary" href={whitepaperUrl("roles", role.code)}>
          {ROLE_WHITEPAPER_LINK}
        </a>
        <a className="primary" href="/">
          前往測驗首頁
          <ArrowRight size={17} />
        </a>
      </div>
    </main>
  );
}
export function RoleMissing() {
  useEffect(() => {
    document.title = "選擇角色｜行銷角色圖鑑";
  }, []);
  return (
    <main id="main" className="role-missing">
      <h1>請從角色圖鑑選擇一個角色</h1>
      <p>角色代碼範圍為 M0A1 至 M4A4，圖鑑提供 20 個角色的完整入口</p>
      <a className="primary" href="/roles">
        開啟角色圖鑑
        <ArrowRight size={18} />
      </a>
    </main>
  );
}
