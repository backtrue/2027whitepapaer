import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { shareStartPath } from "../shared/links";
import { getRole } from "./roles";
import { RolePortrait } from "./RolePages";
import { Matrix } from "./components";
import { currentSharedPosition, sharedAxisLabel } from "./result-sharing";

export function SharedResult() {
  const [position, setPosition] = useState(() => currentSharedPosition());
  useEffect(() => {
    const update = () => setPosition(currentSharedPosition());
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, []);
  const role = position ? getRole(position.M + position.A) : undefined;
  useEffect(() => {
    document.title = role
      ? `${role.name}｜2027 行銷人戰力測驗`
      : "分享結果｜2027 行銷人戰力測驗";
  }, [role]);
  return (
    <main id="main" className="result-main shared-result" tabIndex={-1}>
      <section className="result-heading">
        <p>朋友分享的測驗結果</p>
        <h1>{role ? "一起認識這個行銷戰力角色" : "行銷戰力探索"}</h1>
        <p>
          {position
            ? "從行銷專業與 AI 工作能力，看見不同的協作特色"
            : "這個分享連結需要完整的雙軸定位"}
        </p>
        <a className="primary shared-cta" href={shareStartPath(role?.code)}>
          我也來測
          <ArrowRight size={18} />
        </a>
      </section>
      {position && (
        <>
          {role && (
            <section
              className="result-character"
              aria-labelledby="shared-role-name"
            >
              <div>
                <p>行銷戰力角色</p>
                <h2 id="shared-role-name">{role.name}</h2>
                <p>{role.summary}</p>
              </div>
              <RolePortrait key={role.code} role={role} large />
            </section>
          )}
          <div className="shared-axes">
            <article>
              <h2>行銷專業</h2>
              <p>{sharedAxisLabel(position.M)}</p>
            </article>
            <article>
              <h2>AI 工作能力</h2>
              <p>{sharedAxisLabel(position.A)}</p>
            </article>
          </div>
          {role && (
            <section className="result-matrix">
              <div>
                <h2>雙軸位置</h2>
                <p>
                  {role.name}・{sharedAxisLabel(position.M)} ×{" "}
                  {sharedAxisLabel(position.A)}
                </p>
              </div>
              <Matrix position={{ M: position.M, A: position.A }} />
            </section>
          )}
        </>
      )}
      <section className="shared-start">
        <a href={shareStartPath(role?.code)} className="primary">
          我也來測
          <ArrowRight size={18} />
        </a>
        <p>25 題，探索自己的行銷戰力角色</p>
      </section>
    </main>
  );
}
