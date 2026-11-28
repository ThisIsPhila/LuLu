import React from 'react';
import type { StickerVariant } from '../notebook';

export const STICKER_CATALOG: {
  variant: StickerVariant;
  label: string;
  defaultWidth: number;
}[] = [
  { variant: 'love-what-u-do', label: 'Love What U Do', defaultWidth: 36 },
  { variant: 'i-got-this-lift', label: 'I Got This (Lift)', defaultWidth: 34 },
  { variant: 'you-are-doing-amazing', label: 'You Are Doing Amazing', defaultWidth: 36 },
  { variant: 'i-got-this-pill', label: 'I Got This.', defaultWidth: 34 },
  { variant: 'i-did-it-star', label: 'I Did It!', defaultWidth: 22 },
  { variant: 'i-am-here-pin', label: 'I Am Here', defaultWidth: 22 },
  { variant: 'close-my-tabs', label: 'Close All My Tabs', defaultWidth: 28 },
];

const HAND_FONT = "'Short Stack', 'Patrick Hand', 'Caveat', cursive";
const SANS_FONT = "'Plus Jakarta Sans', system-ui, sans-serif";

export function StickerArtwork({
  variant,
  className,
}: {
  variant: StickerVariant;
  className?: string;
}): React.ReactElement {
  const combinedClassName = className ? `sticker-diecut ${className}` : 'sticker-diecut';

  switch (variant) {
    case 'love-what-u-do':
      return (
        <svg
          viewBox="0 0 260 284"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="Love what you do and love how you do it sticker"
        >
          {/* Die-cut white border */}
          <rect
            x="10"
            y="10"
            width="240"
            height="264"
            rx="16"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          {/* Outer Polaroid/app frame */}
          <rect
            x="14"
            y="14"
            width="232"
            height="256"
            rx="11"
            fill="#FAF6EC"
            stroke="#223645"
            strokeWidth="2.8"
          />
          {/* Top dark-blue bar */}
          <path
            d="M14 25 C14 18.9 18.9 14 25 14 L235 14 C241.1 14 246 18.9 246 25 L246 44 L14 44 Z"
            fill="#244764"
            stroke="#223645"
            strokeWidth="2.4"
          />
          {/* Top bar icons: 8, scribble, triangle */}
          <text
            x="30"
            y="34"
            fill="#F9F4E8"
            fontSize="15"
            fontWeight="700"
            fontFamily={HAND_FONT}
          >
            8
          </text>
          <path
            d="M114 30 C118 23, 124 35, 129 27 C134 21, 139 34, 145 27"
            fill="none"
            stroke="#F9F4E8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <polygon
            points="222,23 233,29 222,35"
            fill="none"
            stroke="#F9F4E8"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {/* Warm yellow inner background */}
          <rect
            x="26"
            y="54"
            width="208"
            height="148"
            rx="5"
            fill="#F9DE72"
            stroke="#223645"
            strokeWidth="2.3"
          />
          {/* Little background sparkle doodles */}
          <path
            d="M46 74 L48 80 L54 82 L48 84 L46 90 L44 84 L38 82 L44 80 Z"
            fill="#FAF6EC"
            stroke="#223645"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="210" cy="76" r="3.2" fill="#E38474" />
          <circle cx="52" cy="176" r="2.5" fill="#223645" opacity="0.25" />

          {/* Cute line-art character with glasses resting chin on hands */}
          {/* Hair back */}
          <path
            d="M84 142 C82 95, 102 74, 130 74 C158 74, 178 95, 176 142 C175 152, 168 158, 162 158 L98 158 C92 158, 85 152, 84 142 Z"
            fill="#324654"
            stroke="#223645"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Face */}
          <path
            d="M96 118 C96 96, 111 86, 130 86 C149 86, 164 96, 164 118 C164 141, 149 156, 130 156 C111 156, 96 141, 96 118 Z"
            fill="#FBF7EE"
            stroke="#223645"
            strokeWidth="2.5"
          />
          {/* Hair bangs */}
          <path
            d="M95 112 C102 95, 118 92, 129 98 C139 91, 155 94, 165 112 C161 90, 147 81, 130 81 C113 81, 99 90, 95 112 Z"
            fill="#324654"
          />
          {/* Ears */}
          <circle cx="95" cy="123" r="5.5" fill="#FBF7EE" stroke="#223645" strokeWidth="2.2" />
          <circle cx="165" cy="123" r="5.5" fill="#FBF7EE" stroke="#223645" strokeWidth="2.2" />
          {/* Round glasses */}
          <circle cx="115" cy="121" r="11.5" fill="#FFFFFF" fillOpacity="0.4" stroke="#223645" strokeWidth="2.4" />
          <circle cx="145" cy="121" r="11.5" fill="#FFFFFF" fillOpacity="0.4" stroke="#223645" strokeWidth="2.4" />
          <path d="M126.5 121 Q130 118 133.5 121" fill="none" stroke="#223645" strokeWidth="2.3" />
          <line x1="97" y1="119" x2="103.5" y2="120" stroke="#223645" strokeWidth="2.2" />
          <line x1="156.5" y1="120" x2="163" y2="119" stroke="#223645" strokeWidth="2.2" />
          {/* Eyes & rosy cheeks */}
          <circle cx="115" cy="121" r="2.2" fill="#223645" />
          <circle cx="145" cy="121" r="2.2" fill="#223645" />
          <ellipse cx="106" cy="134" rx="5.5" ry="3.2" fill="#F29E8E" opacity="0.7" />
          <ellipse cx="154" cy="134" rx="5.5" ry="3.2" fill="#F29E8E" opacity="0.7" />
          {/* Gentle smile */}
          <path
            d="M123 139 Q130 144 137 139"
            fill="none"
            stroke="#223645"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Sleeves / Arms resting on bottom edge */}
          <path
            d="M74 202 C78 176, 94 166, 112 166 L148 166 C166 166, 182 176, 186 202 Z"
            fill="#5E839B"
            stroke="#223645"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Hands cupping chin */}
          <ellipse cx="115" cy="161" rx="12" ry="8.5" transform="rotate(-14 115 161)" fill="#FBF7EE" stroke="#223645" strokeWidth="2.3" />
          <ellipse cx="145" cy="161" rx="12" ry="8.5" transform="rotate(14 145 161)" fill="#FBF7EE" stroke="#223645" strokeWidth="2.3" />

          {/* Handwritten bold caption */}
          <text
            x="130"
            y="224"
            textAnchor="middle"
            fill="#1F2E38"
            fontSize="14.5"
            fontWeight="700"
            fontFamily={HAND_FONT}
            letterSpacing="0.03em"
          >
            LOVE WHAT U DO
          </text>
          <text
            x="130"
            y="244"
            textAnchor="middle"
            fill="#1F2E38"
            fontSize="13.5"
            fontWeight="700"
            fontFamily={HAND_FONT}
            letterSpacing="0.02em"
          >
            AND LOVE HOW YOU DO IT
          </text>
          {/* Tiny heart */}
          <path
            d="M130 259 C130 259 123 254 123 250.5 C123 248.5 124.8 247.2 126.7 247.2 C128.2 247.2 129.4 248.1 130 249.2 C130.6 248.1 131.8 247.2 133.3 247.2 C135.2 247.2 137 248.5 137 250.5 C137 254 130 259 130 259 Z"
            fill="#D96B5D"
          />
        </svg>
      );

    case 'i-got-this-lift':
      return (
        <svg
          viewBox="0 0 250 245"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="I got this weightlifting sticker"
        >
          {/* Die-cut white backing contour */}
          <g stroke="#FFFFFF" strokeWidth="22" strokeLinejoin="round" strokeLinecap="round" fill="#FFFFFF">
            <rect x="48" y="20" width="154" height="72" rx="22" />
            <rect x="26" y="88" width="198" height="36" rx="16" />
            <circle cx="125" cy="140" r="34" />
            <rect x="86" y="162" width="78" height="62" rx="24" />
            <line x1="56" y1="106" x2="96" y2="164" />
            <line x1="194" y1="106" x2="154" y2="164" />
          </g>
          {/* Soft cream inner sticker pad */}
          <path
            d="M44 48 C44 26 70 18 125 18 C180 18 206 26 206 48 L216 92 C226 98 226 118 214 126 L190 144 C180 166 176 218 154 224 L96 224 C74 218 70 166 60 144 L36 126 C24 118 24 98 34 92 Z"
            fill="#FDF9EE"
          />

          {/* Stacked terracotta hand-lettering "I GOT THIS" */}
          <text
            x="125"
            y="49"
            textAnchor="middle"
            fill="#C75442"
            fontSize="26"
            fontWeight="800"
            fontFamily={HAND_FONT}
            letterSpacing="0.04em"
          >
            I GOT
          </text>
          <text
            x="125"
            y="78"
            textAnchor="middle"
            fill="#C75442"
            fontSize="28"
            fontWeight="800"
            fontFamily={HAND_FONT}
            letterSpacing="0.05em"
          >
            THIS
          </text>

          {/* Slate-blue barbell overhead */}
          <line
            x1="34"
            y1="104"
            x2="216"
            y2="104"
            stroke="#445F75"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Left weight plates */}
          <rect x="26" y="88" width="12" height="32" rx="4" fill="#5D809B" stroke="#243542" strokeWidth="2.3" />
          <rect x="39" y="82" width="14" height="44" rx="5" fill="#4D6E87" stroke="#243542" strokeWidth="2.3" />
          {/* Right weight plates */}
          <rect x="212" y="88" width="12" height="32" rx="4" fill="#5D809B" stroke="#243542" strokeWidth="2.3" />
          <rect x="197" y="82" width="14" height="44" rx="5" fill="#4D6E87" stroke="#243542" strokeWidth="2.3" />

          {/* Arms holding barbell */}
          <path
            d="M95 168 C78 156, 66 134, 68 106"
            fill="none"
            stroke="#F5D3B8"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M95 168 C78 156, 66 134, 68 106"
            fill="none"
            stroke="#243542"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M155 168 C172 156, 184 134, 182 106"
            fill="none"
            stroke="#F5D3B8"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M155 168 C172 156, 184 134, 182 106"
            fill="none"
            stroke="#243542"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Hands gripping bar */}
          <circle cx="68" cy="104" r="7.5" fill="#F5D3B8" stroke="#243542" strokeWidth="2.2" />
          <circle cx="182" cy="104" r="7.5" fill="#F5D3B8" stroke="#243542" strokeWidth="2.2" />

          {/* Burgundy tank top torso */}
          <path
            d="M95 164 L106 164 L112 174 C120 179, 130 179, 138 174 L144 164 L155 164 L162 218 C162 222, 158 224, 153 224 L97 224 C92 224, 88 222, 88 218 Z"
            fill="#7D2D3D"
            stroke="#243542"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Cheerful bald round head */}
          <circle cx="125" cy="141" r="27" fill="#F7D7BE" stroke="#243542" strokeWidth="2.5" />
          {/* Subtle head shine */}
          <path
            d="M114 121 Q122 117 130 120"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Cheerful eyes & smile */}
          <circle cx="115" cy="139" r="2.6" fill="#243542" />
          <circle cx="135" cy="139" r="2.6" fill="#243542" />
          <ellipse cx="107" cy="146" rx="4.8" ry="2.8" fill="#EB9589" opacity="0.75" />
          <ellipse cx="143" cy="146" rx="4.8" ry="2.8" fill="#EB9589" opacity="0.75" />
          <path
            d="M118 148 Q125 156 132 148"
            fill="none"
            stroke="#243542"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'you-are-doing-amazing':
      return (
        <svg
          viewBox="0 0 265 220"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="You are doing amazing envelope sticker"
        >
          <g transform="rotate(-6 132 110)">
            {/* Die-cut white outer shape */}
            <g stroke="#FFFFFF" strokeWidth="18" strokeLinejoin="round" fill="#FFFFFF">
              <rect x="40" y="26" width="184" height="122" rx="10" />
              <rect x="26" y="76" width="212" height="114" rx="12" />
            </g>

            {/* Burgundy envelope back */}
            <rect
              x="28"
              y="76"
              width="208"
              height="112"
              rx="10"
              fill="#6A2332"
              stroke="#241D22"
              strokeWidth="2.5"
            />
            {/* Cream note card peeking out */}
            <rect
              x="44"
              y="28"
              width="176"
              height="112"
              rx="8"
              fill="#FCF8EC"
              stroke="#24333E"
              strokeWidth="2.4"
            />
            {/* Subtle horizontal note lines */}
            <line x1="60" y1="54" x2="204" y2="54" stroke="#E5DEC9" strokeWidth="1.2" />
            <line x1="60" y1="80" x2="204" y2="80" stroke="#E5DEC9" strokeWidth="1.2" />
            <line x1="60" y1="106" x2="204" y2="106" stroke="#E5DEC9" strokeWidth="1.2" />

            {/* Slate-blue hand-lettered caps */}
            <text
              x="132"
              y="51"
              textAnchor="middle"
              fill="#466884"
              fontSize="17"
              fontWeight="700"
              fontFamily={HAND_FONT}
              letterSpacing="0.06em"
            >
              YOU ARE
            </text>
            <text
              x="132"
              y="76"
              textAnchor="middle"
              fill="#466884"
              fontSize="18"
              fontWeight="700"
              fontFamily={HAND_FONT}
              letterSpacing="0.08em"
            >
              DOING
            </text>
            <text
              x="132"
              y="102"
              textAnchor="middle"
              fill="#466884"
              fontSize="20"
              fontWeight="800"
              fontFamily={HAND_FONT}
              letterSpacing="0.05em"
            >
              AMAZING
            </text>

            {/* Front burgundy envelope pocket folds */}
            <path
              d="M28 96 L132 152 L236 96 L236 178 C236 183.5 231.5 188 226 188 L38 188 C32.5 188 28 183.5 28 178 Z"
              fill="#7E2C3E"
              stroke="#241D22"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M28 184 L106 138 M236 184 L158 138"
              stroke="#5A1B29"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Small wax heart seal */}
            <circle cx="132" cy="154" r="11" fill="#E89A8B" stroke="#241D22" strokeWidth="2" />
            <path
              d="M132 159 C132 159 126.5 155 126.5 152.2 C126.5 150.5 127.8 149.4 129.3 149.4 C130.5 149.4 131.5 150.2 132 151.1 C132.5 150.2 133.5 149.4 134.7 149.4 C136.2 149.4 137.5 150.5 137.5 152.2 C137.5 155 132 159 132 159 Z"
              fill="#FCF8EC"
            />
          </g>
        </svg>
      );

    case 'i-got-this-pill':
      return (
        <svg
          viewBox="0 0 265 112"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="I got this pill button sticker"
        >
          {/* Die-cut white border around organic cream/yellow blob */}
          <path
            d="M34 32 C54 14, 108 14, 152 18 C196 22, 232 18, 246 42 C258 64, 242 94, 206 96 C168 98, 128 94, 82 97 C42 100, 14 82, 16 56 C18 42, 24 38, 34 32 Z"
            fill="#FBE89E"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <path
            d="M34 32 C54 14, 108 14, 152 18 C196 22, 232 18, 246 42 C258 64, 242 94, 206 96 C168 98, 128 94, 82 97 C42 100, 14 82, 16 56 C18 42, 24 38, 34 32 Z"
            fill="#FBE89E"
            stroke="#243542"
            strokeWidth="2.2"
          />

          {/* Slate-blue pill button */}
          <rect
            x="44"
            y="34"
            width="164"
            height="44"
            rx="22"
            fill="#567A95"
            stroke="#243542"
            strokeWidth="2.4"
          />
          <text
            x="126"
            y="62"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="17"
            fontWeight="700"
            fontFamily={SANS_FONT}
            letterSpacing="0.09em"
          >
            I GOT THIS.
          </text>

          {/* Cute hand-drawn sparkles & cursor */}
          <path
            d="M32 28 L34 33 L39 35 L34 37 L32 42 L30 37 L25 35 L30 33 Z"
            fill="#FFFFFF"
            stroke="#243542"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M225 26 L226.5 30 L230.5 31.5 L226.5 33 L225 37 L223.5 33 L219.5 31.5 L223.5 30 Z"
            fill="#E28473"
          />
          {/* Hand-drawn pointer cursor at bottom-right of pill */}
          <polygon
            points="198,64 202,88 209,81 218,89 222,85 213,77 221,72"
            fill="#FFFFFF"
            stroke="#243542"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'i-did-it-star':
      return (
        <svg
          viewBox="0 0 190 185"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="I did it starburst badge sticker"
        >
          <g transform="rotate(-8 95 92)">
            {/* 12-point scalloped starburst */}
            <path
              d="M95 16 L111 32 L133 22 L139 45 L163 45 L157 68 L178 80 L163 99 L175 120 L153 128 L155 152 L132 150 L124 172 L104 160 L86 174 L74 154 L51 159 L50 135 L28 129 L38 107 L20 90 L38 74 L29 52 L52 46 L55 23 L78 32 Z"
              fill="#F9DE76"
              stroke="#FFFFFF"
              strokeWidth="14"
              strokeLinejoin="round"
            />
            <path
              d="M95 16 L111 32 L133 22 L139 45 L163 45 L157 68 L178 80 L163 99 L175 120 L153 128 L155 152 L132 150 L124 172 L104 160 L86 174 L74 154 L51 159 L50 135 L28 129 L38 107 L20 90 L38 74 L29 52 L52 46 L55 23 L78 32 Z"
              fill="#F9DE76"
              stroke="#24323A"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle
              cx="96"
              cy="95"
              r="50"
              fill="none"
              stroke="#24323A"
              strokeWidth="1.4"
              strokeDasharray="3 4"
              opacity="0.45"
            />
            <text
              x="96"
              y="88"
              textAnchor="middle"
              fill="#223038"
              fontSize="21"
              fontWeight="800"
              fontFamily={HAND_FONT}
              letterSpacing="0.04em"
            >
              I DID
            </text>
            <text
              x="96"
              y="114"
              textAnchor="middle"
              fill="#223038"
              fontSize="22"
              fontWeight="800"
              fontFamily={HAND_FONT}
              letterSpacing="0.06em"
            >
              IT!
            </text>
          </g>
        </svg>
      );

    case 'i-am-here-pin':
      return (
        <svg
          viewBox="0 0 185 88"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="I am here location badge sticker"
        >
          {/* Die-cut white border with bottom pointer */}
          <path
            d="M28 14 L157 14 C166 14 172 20 172 29 L172 51 C172 60 166 66 157 66 L104 66 L92.5 78 L81 66 L28 66 C19 66 13 60 13 51 L13 29 C13 20 19 14 28 14 Z"
            fill="#C3D6EA"
            stroke="#FFFFFF"
            strokeWidth="11"
            strokeLinejoin="round"
          />
          <path
            d="M28 14 L157 14 C166 14 172 20 172 29 L172 51 C172 60 166 66 157 66 L104 66 L92.5 78 L81 66 L28 66 C19 66 13 60 13 51 L13 29 C13 20 19 14 28 14 Z"
            fill="#C3D6EA"
            stroke="#253A4A"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Tiny map pin icon */}
          <path
            d="M39 27 C34 27 30 31 30 36 C30 42.5 39 51 39 51 C39 51 48 42.5 48 36 C48 31 44 27 39 27 Z"
            fill="#DF6D5E"
            stroke="#253A4A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="39" cy="36" r="3" fill="#FDFDFB" />
          <text
            x="106"
            y="45"
            textAnchor="middle"
            fill="#1E303D"
            fontSize="14.5"
            fontWeight="700"
            fontFamily={SANS_FONT}
            letterSpacing="0.08em"
          >
            I AM HERE
          </text>
        </svg>
      );

    case 'close-my-tabs':
      return (
        <svg
          viewBox="0 0 225 138"
          className={combinedClassName}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="Today I will close all my tabs sticker"
        >
          <g transform="rotate(2 112 69)">
            {/* Die-cut white border */}
            <rect
              x="12"
              y="12"
              width="201"
              height="114"
              rx="12"
              fill="#FCE78D"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            {/* Browser / sticky note body */}
            <rect
              x="14"
              y="14"
              width="197"
              height="110"
              rx="9"
              fill="#FCE78D"
              stroke="#24323A"
              strokeWidth="2.4"
            />
            {/* Browser window top bar */}
            <path
              d="M14 23 C14 18 18 14 23 14 L202 14 C207 14 211 18 211 23 L211 36 L14 36 Z"
              fill="#5D829E"
              stroke="#24323A"
              strokeWidth="2.2"
            />
            {/* Window control dots */}
            <circle cx="28" cy="25" r="3" fill="#E98878" />
            <circle cx="38" cy="25" r="3" fill="#FBE384" />
            <circle cx="48" cy="25" r="3" fill="#B5D4B8" />
            {/* Tiny close x */}
            <path
              d="M194 22 L200 28 M200 22 L194 28"
              stroke="#FDFDFB"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Neat dark caps text */}
            <text
              x="112"
              y="63"
              textAnchor="middle"
              fill="#223038"
              fontSize="13.5"
              fontWeight="700"
              fontFamily={SANS_FONT}
              letterSpacing="0.07em"
            >
              TODAY, I WILL
            </text>
            <text
              x="112"
              y="84"
              textAnchor="middle"
              fill="#223038"
              fontSize="13.5"
              fontWeight="800"
              fontFamily={SANS_FONT}
              letterSpacing="0.06em"
            >
              CLOSE ALL MY TABS.
            </text>
            <line
              x1="44"
              y1="96"
              x2="180"
              y2="96"
              stroke="#24323A"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              opacity="0.45"
            />
          </g>
        </svg>
      );
  }
}
