import { Check, Grid2X2, MoveUpRight } from "lucide-react";
import {
  isAdvancedTopic,
  supportsFullMatrix,
  matrixLevels,
} from "../shared/screening";
import type { QuizResult } from "../shared/types";
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="2027 行銷人戰力測驗首頁">
      <span className="brand-mark">
        <Grid2X2 size={23} strokeWidth={1.7} />
      </span>
      <span>
        行銷人戰力測驗<small>2027 Marketing Readiness</small>
      </span>
    </a>
  );
}
export function Matrix({
  result,
  counts,
  position,
}: {
  result?: QuizResult;
  counts?: Record<string, number>;
  position?: { M: string; A: string };
}) {
  return (
    <div className="matrix-wrap">
      <table className="matrix">
        <caption>
          {counts ? "M × A 交叉分布" : "行銷專業 × AI 工作能力"}
        </caption>
        <thead>
          <tr>
            <th scope="col">A / M</th>
            {matrixLevels.M.map((m) => (
              <th scope="col" key={m}>
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...matrixLevels.A].reverse().map((a) => (
            <tr key={a}>
              <th scope="row">{a}</th>
              {matrixLevels.M.map((m) => {
                const unavailable = counts
                  ? !Object.hasOwn(counts, `${m}:${a}`)
                  : result &&
                    !supportsFullMatrix(result) &&
                    (isAdvancedTopic(m) || isAdvancedTopic(a));
                const selected = position ?? result?.position;
                const active = selected?.M === m && selected.A === a;
                return (
                  <td
                    key={m}
                    className={
                      active ? "located" : unavailable ? "matrix-evidence" : ""
                    }
                    aria-label={`${m} 與 ${a}${active ? "，目前測試定位" : ""}${unavailable ? "，須實務證據" : counts ? `，${counts[`${m}:${a}`]} 筆` : ""}`}
                  >
                    {unavailable ? (
                      "須實證"
                    ) : active ? (
                      <Check size={21} aria-hidden="true" />
                    ) : counts ? (
                      counts[`${m}:${a}`]
                    ) : (
                      <span className="matrix-dot" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function CompassArt() {
  return (
    <svg
      className="compass-art"
      viewBox="0 0 560 470"
      role="img"
      aria-labelledby="art-title"
    >
      <title id="art-title">
        行銷專業與 AI 工作能力各自向上延伸的雙軸探索圖
      </title>
      <ellipse cx="286" cy="393" rx="240" ry="40" fill="#DCE9E5" />
      <path d="M80 368 292 250 493 366 280 445Z" fill="#E8F1ED" />
      <path d="M114 347 288 247 446 338 272 438Z" fill="#D5E6DE" />
      <path d="m114 347 158 91v-60l-158-91Z" fill="#91BEB0" />
      <path d="m114 287 174-100 158 91-174 100Z" fill="#DAEAE1" />
      <path d="m272 378 174-100v60L272 438Z" fill="#6F9F8E" />
      <path d="m288 187 98-56 85 49-99 57Z" fill="#E9E3F4" />
      <path d="m288 187 84 50v101l-84-49Z" fill="#B2A0CB" />
      <path d="m372 237 99-57v101l-99 57Z" fill="#8C78AC" />
      <path d="m153 273 74-42 64 37-74 43Z" fill="#F9DB91" />
      <path d="m153 273 64 38v67l-64-37Z" fill="#E4B859" />
      <path d="m217 311 74-43v67l-74 43Z" fill="#CFA04A" />
      <path
        d="M295 177V76m0 0-10 16m10-16 10 16"
        fill="none"
        stroke="#7C66A0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m310 380 154 10m0 0-15-10m15 10-16 8"
        fill="none"
        stroke="#397D69"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="267" y="22" width="56" height="42" rx="14" fill="#ECE9F5" />
      <text
        x="295"
        y="51"
        textAnchor="middle"
        fill="#75618F"
        fontSize="25"
        fontWeight="600"
      >
        A
      </text>
      <rect x="477" y="369" width="56" height="42" rx="14" fill="#E1EFEB" />
      <text
        x="505"
        y="398"
        textAnchor="middle"
        fill="#397D69"
        fontSize="25"
        fontWeight="600"
      >
        M
      </text>
      <circle cx="224" cy="180" r="18" fill="#D99D7E" />
      <path d="M205 176q0-30 32-17l5 21-13-8-23 11Z" fill="#354B47" />
      <path d="m207 203-15 61 49 4-4-64Z" fill="#397D69" />
      <path
        d="m202 264-3 48m31-44 7 43"
        stroke="#354B47"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="m206 214-32 30m58-29 25-25"
        stroke="#D99D7E"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <rect
        x="247"
        y="169"
        width="36"
        height="28"
        rx="3"
        transform="rotate(-12 247 169)"
        fill="#F4F7F4"
      />
      <circle cx="397" cy="109" r="17" fill="#D8A583" />
      <path d="M381 107q-4-27 27-22l8 22-19-6-16 10Z" fill="#514560" />
      <path d="m383 130-9 61 45-5-7-52Z" fill="#8C78AC" />
      <path
        d="m384 190 3 41m21-45 8 36"
        stroke="#514560"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="m384 141-31 14m54-14 22 20"
        stroke="#D8A583"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <g transform="translate(77 150) rotate(-8)">
        <rect width="77" height="66" rx="12" fill="#FFF" stroke="#DCE9E5" />
        <path
          d="M19 45V32m18 13V23m18 22V15"
          stroke="#397D69"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(447 69) rotate(10)">
        <rect width="64" height="64" rx="14" fill="#F3EFCF" />
        <path d="m31 14 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#C29B43" />
      </g>
      <path
        d="m81 353 11-46 12 46m-12-9 18-13"
        stroke="#7BA48B"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="343" cy="330" r="8" fill="#F2C66D" />
      <circle cx="146" cy="397" r="5" fill="#8C78AC" />
    </svg>
  );
}
export function ArrowIcon() {
  return <MoveUpRight size={19} aria-hidden="true" />;
}
