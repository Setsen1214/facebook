import type { CSSProperties } from "react";
import type { Bot } from "@/lib/i18n/copy/pitch-battle";
import f from "./figures.module.css";

type Props = { bot: Bot; style?: CSSProperties };

/** An invented bot account drawn as a horned devil profile card. Illustrative, not a real account. */
export function BotCard({ bot, style }: Props) {
  return (
    <article className={f.bot} style={style}>
      <svg className={f.botAvatar} viewBox="0 0 64 64" aria-hidden="true">
        <path className={f.horn} d="M14 22 L8 4 L24 16Z" />
        <path className={f.horn} d="M50 22 L56 4 L40 16Z" />
        <circle className={f.botHead} cx="32" cy="34" r="22" />
        <path className={f.botEye} d="M20 30 L29 34 L20 36Z" />
        <path className={f.botEye} d="M44 30 L35 34 L44 36Z" />
        <path className={f.botMouth} d="M22 45 Q32 52 42 45" />
      </svg>
      <div className={f.botBody}>
        <p className={f.botName}>
          {bot.name} <span>@{bot.handle}</span>
        </p>
        <p className={f.botText} lang="mn">{bot.text}</p>
        <p className={f.botMeta}>
          <b>{bot.tag}</b> · {bot.meta}
        </p>
      </div>
    </article>
  );
}
