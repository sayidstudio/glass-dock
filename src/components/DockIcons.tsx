import React from 'react';

interface IconProps {
  size: number;
}

/**
 * Exact macOS Tahoe continuous-curvature squircle (~22.5% corner radius, Apple continuous corner curve)
 * matching every app icon in Ref #1-#6 millimeter-for-millimeter.
 */
const SQUIRCLE_PATH =
  'M 22.8 0 L 77.2 0 C 92.4 0, 100 7.6, 100 22.8 L 100 77.2 C 100 92.4, 92.4 100, 77.2 100 L 22.8 100 C 7.6 100, 0 92.4, 0 77.2 L 0 22.8 C 0 7.6, 7.6 0, 22.8 0 Z';

/**
 * 1. Finder — exact macOS 26 Tahoe icon from Ref #1-#6:
 * Vibrant sky-blue outer rounded shell framing the sculpted white right face (visibly inset on top/right/bottom!),
 * crisp dark-blue eyes and signature curved Finder smile.
 */
export const FinderIcon: React.FC<IconProps> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    shapeRendering="geometricPrecision"
    xmlns="http://www.w3.org/2000/svg"
    className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
  >
    <defs>
      <clipPath id="finder-squircle">
        <path d={SQUIRCLE_PATH} />
      </clipPath>
      <linearGradient id="finder-blue-base" x1="18" y1="0" x2="46" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4BC8FF" />
        <stop offset="46%" stopColor="#269DFA" />
        <stop offset="100%" stopColor="#1479F2" />
      </linearGradient>
      <linearGradient id="finder-white-face" x1="50" y1="7" x2="92" y2="93" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="72%" stopColor="#F2F7FF" />
        <stop offset="100%" stopColor="#DFEDFF" />
      </linearGradient>
      <linearGradient id="finder-bevel" x1="12" y1="0" x2="88" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(255,255,255,0.68)" />
        <stop offset="38%" stopColor="rgba(255,255,255,0.12)" />
        <stop offset="68%" stopColor="rgba(18,90,210,0.10)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0.42)" />
      </linearGradient>
    </defs>
    <g clipPath="url(#finder-squircle)">
      {/* Vibrant sky-blue outer Tahoe Finder shell */}
      <rect width="100" height="100" fill="url(#finder-blue-base)" />
      {/* Inset sculpted white right face (leaves the authentic sky-blue margin around top/right/bottom like Ref #5 & #6!) */}
      <path
        d="M 52.5 7.2 L 76.5 7.2 C 88.2 7.2, 92.8 11.8, 92.8 23.5 L 92.8 76.5 C 92.8 88.2, 88.2 92.8, 76.5 92.8 L 57.5 92.8 C 54.6 83.2, 53.2 71.5, 53.2 58.6 L 42.6 58.6 C 42.6 44.5, 46.8 24.8, 52.5 7.2 Z"
        fill="url(#finder-white-face)"
      />
      {/* Delicate shadow crease tracing the nose ridge */}
      <path
        d="M 52.5 7.2 C 46.8 24.8, 42.6 44.5, 42.6 58.6 L 53.2 58.6 C 53.2 71.5, 54.6 83.2, 57.5 92.8"
        stroke="rgba(16, 84, 180, 0.24)"
        strokeWidth="2.0"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Crisp vertical pill eyes matching Ref #5 & #6 */}
      <rect x="28.2" y="31.5" width="4.2" height="10.4" rx="2.1" fill="#0B2040" />
      <rect x="67.6" y="31.5" width="4.2" height="10.4" rx="2.1" fill="#0B2040" />
      {/* Exact delicate Tahoe smile arc */}
      <path
        d="M 24.5 64.2 C 37.5 76.2, 62.5 76.2, 75.5 64.2"
        stroke="#0B2040"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d={SQUIRCLE_PATH} stroke="url(#finder-bevel)" strokeWidth="2.4" fill="none" />
    </g>
  </svg>
);

/**
 * 2. System Settings — exact macOS Tahoe metallic gray squircle with 32 crisp fine gear teeth,
 * recessed dual-ring cog detail, and 3 slender metallic spokes (matching Ref #5 & #6).
 */
export const SettingsIcon: React.FC<IconProps> = ({ size }) => {
  const outerTeeth = Array.from({ length: 32 }, (_, i) => i * 11.25);
  const innerTeeth = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      shapeRendering="geometricPrecision"
      xmlns="http://www.w3.org/2000/svg"
      className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
    >
      <defs>
        <clipPath id="settings-squircle">
          <path d={SQUIRCLE_PATH} />
        </clipPath>
        <linearGradient id="settings-metal-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A9FA7" />
          <stop offset="52%" stopColor="#7E838B" />
          <stop offset="100%" stopColor="#6A6F78" />
        </linearGradient>
        <linearGradient id="settings-gear-bright" x1="25" y1="12" x2="75" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8F9FB" />
          <stop offset="55%" stopColor="#DDE1E8" />
          <stop offset="100%" stopColor="#BFC5CF" />
        </linearGradient>
        <linearGradient id="settings-rim-sheen" x1="10" y1="0" x2="90" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.58)" />
          <stop offset="45%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.34)" />
        </linearGradient>
      </defs>
      <g clipPath="url(#settings-squircle)">
        <rect width="100" height="100" fill="url(#settings-metal-bg)" />
        {/* Soft medium-gray recessed gear well (NOT pitch black!) */}
        <circle cx="50" cy="50" r="36.5" fill="rgba(54, 58, 66, 0.28)" />
        {/* 32 crisp fine outer gear teeth */}
        <g transform="translate(50 50)">
          {outerTeeth.map((deg) => (
            <rect
              key={deg}
              x="-1.45"
              y="-40.5"
              width="2.9"
              height="7.6"
              rx="0.7"
              fill="url(#settings-gear-bright)"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        {/* Outer brushed silver gear rim */}
        <circle cx="50" cy="50" r="34.0" stroke="url(#settings-gear-bright)" strokeWidth="4.4" fill="none" />
        {/* Soft recessed metallic channel */}
        <circle cx="50" cy="50" r="29.6" stroke="rgba(68, 72, 82, 0.42)" strokeWidth="4.0" fill="none" />
        {/* Fine secondary inner gear teeth */}
        <g transform="translate(50 50)">
          {innerTeeth.map((deg) => (
            <rect
              key={deg}
              x="-1.1"
              y="-28.6"
              width="2.2"
              height="4.0"
              rx="0.5"
              fill="rgba(232, 236, 242, 0.78)"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        {/* Inner polished silver ring */}
        <circle cx="50" cy="50" r="23.5" stroke="url(#settings-gear-bright)" strokeWidth="2.4" fill="none" />
        {/* 3 slender rotor spokes matching exact macOS Tahoe angle in Ref #5 & #6 */}
        <g transform="translate(50 50)">
          {[312, 72, 192].map((deg) => (
            <path
              key={deg}
              d="M -2.2 -6 L -2.8 -23.5 L 2.8 -23.5 L 2.2 -6 Z"
              fill="url(#settings-gear-bright)"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        {/* Center metallic axle hub */}
        <circle cx="50" cy="50" r="7.4" fill="url(#settings-gear-bright)" stroke="rgba(64,68,78,0.28)" strokeWidth="1.2" />
        <circle cx="50" cy="50" r="3.6" fill="#6D727B" />
        <path d={SQUIRCLE_PATH} stroke="url(#settings-rim-sheen)" strokeWidth="2.4" fill="none" />
      </g>
    </svg>
  );
};

/**
 * 3. Claude — warm coral-terracotta squircle with authentic organic 11-ray white starburst (Ref #1-#6).
 */
export const ClaudeIcon: React.FC<IconProps> = ({ size }) => {
  const rays = [
    { angle: -92, len: 35, w: 6.4 },
    { angle: -58, len: 32, w: 6.0 },
    { angle: -25, len: 36, w: 6.4 },
    { angle: 8, len: 32, w: 5.9 },
    { angle: 41, len: 35, w: 6.2 },
    { angle: 75, len: 33, w: 6.1 },
    { angle: 108, len: 36, w: 6.4 },
    { angle: 141, len: 31, w: 5.8 },
    { angle: 173, len: 35, w: 6.2 },
    { angle: 205, len: 32, w: 5.9 },
    { angle: 237, len: 34, w: 6.1 },
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      shapeRendering="geometricPrecision"
      xmlns="http://www.w3.org/2000/svg"
      className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
    >
      <defs>
        <clipPath id="claude-squircle">
          <path d={SQUIRCLE_PATH} />
        </clipPath>
        <linearGradient id="claude-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DF7248" />
          <stop offset="56%" stopColor="#D45F38" />
          <stop offset="100%" stopColor="#BE4D29" />
        </linearGradient>
        <linearGradient id="claude-rim-sheen" x1="10" y1="0" x2="90" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
          <stop offset="45%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.30)" />
        </linearGradient>
      </defs>
      <g clipPath="url(#claude-squircle)">
        <rect width="100" height="100" fill="url(#claude-bg)" />
        <g transform="translate(50 50) scale(1.06)">
          {rays.map((r, i) => (
            <path
              key={i}
              d={`M -${r.w * 0.34} 0 L -${r.w * 0.52} -${r.len} A ${r.w * 0.52} ${r.w * 0.52} 0 0 1 ${r.w * 0.52} -${r.len} L ${r.w * 0.34} 0 Z`}
              fill="#FFFDF9"
              transform={`rotate(${r.angle})`}
            />
          ))}
          <circle cx="0" cy="0" r="8.2" fill="#FFFDF9" />
        </g>
        <path d={SQUIRCLE_PATH} stroke="url(#claude-rim-sheen)" strokeWidth="2.4" fill="none" />
      </g>
    </svg>
  );
};

/**
 * 4. Sun-Dome App (exact 4th icon from all 6 reference screenshots):
 * Crisp bright white macOS squircle with the exact golden-yellow rising dome & soft concave lower curve.
 */
export const SunDomeIcon: React.FC<IconProps> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    shapeRendering="geometricPrecision"
    xmlns="http://www.w3.org/2000/svg"
    className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.40)]"
  >
    <defs>
      <clipPath id="sundome-squircle">
        <path d={SQUIRCLE_PATH} />
      </clipPath>
      <linearGradient id="sundome-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="80%" stopColor="#F4F5F8" />
        <stop offset="100%" stopColor="#E4E7EE" />
      </linearGradient>
      <linearGradient id="sundome-gold" x1="50" y1="18" x2="50" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F7D645" />
        <stop offset="60%" stopColor="#F0C72D" />
        <stop offset="100%" stopColor="#E4B61C" />
      </linearGradient>
    </defs>
    <g clipPath="url(#sundome-squircle)">
      <rect width="100" height="100" fill="url(#sundome-bg)" />
      <path
        d="M 15.5 67.5 C 13.5 36.5, 30 19.5, 50 19.5 C 70 19.5, 86.5 36.5, 84.5 67.5 C 84 75.5, 79 79.5, 72.5 76.8 C 60.5 71.8, 39.5 71.8, 27.5 76.8 C 21 79.5, 16 75.5, 15.5 67.5 Z"
        fill="url(#sundome-gold)"
      />
      <path d={SQUIRCLE_PATH} stroke="rgba(255,255,255,0.68)" strokeWidth="2.4" fill="none" />
    </g>
  </svg>
);

/**
 * 5. Spotify — pure obsidian-black macOS squircle with vibrant #1ED760 green circle & 3 angled black waves.
 */
export const SpotifyIcon: React.FC<IconProps> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    shapeRendering="geometricPrecision"
    xmlns="http://www.w3.org/2000/svg"
    className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.52)]"
  >
    <defs>
      <clipPath id="spotify-squircle">
        <path d={SQUIRCLE_PATH} />
      </clipPath>
      <radialGradient id="spotify-green" cx="46%" cy="34%" r="66%">
        <stop offset="0%" stopColor="#32E471" />
        <stop offset="65%" stopColor="#1ED760" />
        <stop offset="100%" stopColor="#15B44D" />
      </radialGradient>
    </defs>
    <g clipPath="url(#spotify-squircle)">
      <rect width="100" height="100" fill="#050607" />
      <circle cx="50" cy="50" r="38.5" fill="url(#spotify-green)" />
      <g transform="rotate(6 50 50) scale(1.06) translate(-2.83 -2.83)">
        <path
          d="M 28.5 39.5 C 43 34.8, 61 36, 73.5 42.5"
          stroke="#050607"
          strokeWidth="6.2"
          strokeLinecap="round"
        />
        <path
          d="M 32.5 51.5 C 44.8 47.8, 59 48.8, 69 54.0"
          stroke="#050607"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 36 62.6 C 46.2 59.8, 57.2 60.5, 65 64.6"
          stroke="#050607"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      </g>
      <path d={SQUIRCLE_PATH} stroke="rgba(255,255,255,0.03)" strokeWidth="1.5" fill="none" />
    </g>
  </svg>
);

/**
 * 6. macOS Tahoe Liquid Glass Trash Bin — exact smooth frosted translucent glass vessel
 * matching Ref #2, #3, #4 (clean frosted luminous base, smoky translucent mid-body, bright top rim).
 */
export const LiquidTrashIcon: React.FC<IconProps> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    shapeRendering="geometricPrecision"
    xmlns="http://www.w3.org/2000/svg"
    className="block drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
  >
    <defs>
      <linearGradient id="trash-frosted-body" x1="50" y1="4" x2="50" y2="98" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(204, 212, 226, 0.44)" />
        <stop offset="38%" stopColor="rgba(174, 184, 204, 0.44)" />
        <stop offset="76%" stopColor="rgba(226, 232, 244, 0.84)" />
        <stop offset="100%" stopColor="rgba(248, 250, 255, 0.96)" />
      </linearGradient>
      <linearGradient id="trash-cylinder-sheen" x1="8" y1="50" x2="92" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.64)" />
        <stop offset="14%" stopColor="rgba(255, 255, 255, 0.18)" />
        <stop offset="48%" stopColor="rgba(255, 255, 255, 0.02)" />
        <stop offset="86%" stopColor="rgba(255, 255, 255, 0.20)" />
        <stop offset="100%" stopColor="rgba(255, 255, 255, 0.58)" />
      </linearGradient>
      <linearGradient id="trash-diagonal-gloss" x1="12" y1="6" x2="82" y2="94" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.34)" />
        <stop offset="42%" stopColor="rgba(255, 255, 255, 0.04)" />
        <stop offset="100%" stopColor="rgba(255, 255, 255, 0.16)" />
      </linearGradient>
      <linearGradient id="trash-top-lip" x1="50" y1="1" x2="50" y2="12" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.94)" />
        <stop offset="100%" stopColor="rgba(208, 216, 232, 0.55)" />
      </linearGradient>
    </defs>

    {/* Full-height flush-aligned Liquid Glass wastebasket (matches top/bottom/side margins of all square app icons!) */}
    <path
      d="M 8.5 6.5 L 18.5 87 C 19.6 94.2, 25.5 98, 33.8 98 L 66.2 98 C 74.5 98, 80.4 94.2, 81.5 87 L 91.5 6.5 Z"
      fill="url(#trash-frosted-body)"
    />
    {/* Smooth cylindrical edge specular glow */}
    <path
      d="M 8.5 6.5 L 18.5 87 C 19.6 94.2, 25.5 98, 33.8 98 L 66.2 98 C 74.5 98, 80.4 94.2, 81.5 87 L 91.5 6.5 Z"
      fill="url(#trash-cylinder-sheen)"
    />
    {/* Subtle diagonal optical glass luster across the frosted vessel */}
    <path
      d="M 8.5 6.5 L 18.5 87 C 19.6 94.2, 25.5 98, 33.8 98 L 66.2 98 C 74.5 98, 80.4 94.2, 81.5 87 L 91.5 6.5 Z"
      fill="url(#trash-diagonal-gloss)"
    />
    {/* Crisp crystal glass outer edge highlight */}
    <path
      d="M 8.5 6.5 L 18.5 87 C 19.6 94.2, 25.5 98, 33.8 98 L 66.2 98 C 74.5 98, 80.4 94.2, 81.5 87 L 91.5 6.5"
      stroke="rgba(255, 255, 255, 0.48)"
      strokeWidth="1.6"
      strokeLinejoin="round"
      fill="none"
    />
    {/* Soft luminous top elliptical glass rim aligned flush with app icon tops */}
    <ellipse
      cx="50"
      cy="6.5"
      rx="41.5"
      ry="3.6"
      fill="rgba(232, 238, 248, 0.44)"
      stroke="url(#trash-top-lip)"
      strokeWidth="2.0"
    />
    {/* Translucent glass refraction thickness band right beneath top rim */}
    <path
      d="M 10.5 10.2 Q 50 13.8 89.5 10.2"
      stroke="rgba(255, 255, 255, 0.42)"
      strokeWidth="1.8"
      fill="none"
    />
    {/* Luminous frosted glass base reflection */}
    <path
      d="M 24 93.4 C 33 97.2, 67 97.2, 76 93.4"
      stroke="rgba(255, 255, 255, 0.94)"
      strokeWidth="3.0"
      strokeLinecap="round"
    />
  </svg>
);
