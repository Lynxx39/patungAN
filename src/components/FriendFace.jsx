import { useState } from "react";
import { Check, Flame } from "lucide-react";

const BASE = import.meta.env.BASE_URL;
const AVATAR_VARIANTS = [
  { src: `${BASE}assets/avatar_1.jpg`, filter: "none", flip: false },
  { src: `${BASE}assets/avatar_2.jpg`, filter: "none", flip: false },
  { src: `${BASE}assets/avatar_3.jpg`, filter: "none", flip: false },
  { src: `${BASE}assets/avatar_2.jpg`, filter: "hue-rotate(120deg) saturate(1.06)", flip: true },
  { src: `${BASE}assets/avatar_1.jpg`, filter: "hue-rotate(-45deg) saturate(1.1)", flip: true },
  { src: `${BASE}assets/avatar_3.jpg`, filter: "hue-rotate(95deg) saturate(1.05)", flip: true },
];

export default function FriendFace({ colorIdx = 0, status = "normal", size = 48 }) {
  const [failed, setFailed] = useState(false);
  const variant = AVATAR_VARIANTS[colorIdx % AVATAR_VARIANTS.length];

  return (
    <span className="friend-avatar-wrap" style={{ width: size, height: size }}>
      <span className="friend-avatar-ring">
        {!failed ? (
          <img
            src={variant.src}
            alt="Avatar teman"
            width={size}
            height={size}
            draggable={false}
            onError={() => setFailed(true)}
            className="friend-avatar-img"
            style={{
              filter: variant.filter,
              transform: variant.flip ? "scaleX(-1)" : undefined,
            }}
          />
        ) : (
          <span className="friend-avatar-fallback" aria-hidden="true">
            {colorIdx + 1}
          </span>
        )}
      </span>

      {status === "paid" && (
        <span className="avatar-status-dot is-paid" aria-hidden="true">
          <Check size={11} strokeWidth={3.2} />
        </span>
      )}
      {status === "heavy" && (
        <span className="avatar-status-dot is-heavy" aria-hidden="true">
          <Flame size={11} strokeWidth={2.6} />
        </span>
      )}
    </span>
  );
}
