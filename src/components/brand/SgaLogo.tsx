import { useId } from "react";
import { cn } from "@/utils/cn";

/**
 * Logo resmi Student Government Associate (SGA) | Cakrawala University.
 * - variant="compact": Shield + Divider + Cakrawala emblem (persis seperti top navbar).
 * - variant="full": Shield dengan teks melingkar "Student Government Associate" + Gold Divider + Cakrawala emblem.
 */
export function SgaLogo({
  variant = "compact",
  className,
}: {
  variant?: "compact" | "full";
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const leftArcId = `sga-left-${uid}`;
  const rightArcId = `sga-right-${uid}`;

  if (variant === "compact") {
    return (
      <svg
        viewBox="0 0 132 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("h-8 w-auto shrink-0", className)}
        aria-label="SGA Cakrawala Logo"
      >
        {/* SGA Shield */}
        <path
          d="M14 9H34L38 13V23C38 31.2 31.8 36.5 24 36.5C16.2 36.5 10 31.2 10 23V13L14 9Z"
          stroke="#F4F7F7"
          strokeWidth="3.6"
          strokeLinejoin="miter"
        />

        {/* Thin Vertical Divider */}
        <line x1="56" y1="6" x2="56" y2="38" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />

        {/* Cakrawala Geometric Lotus / Crystal */}
        {/* Center tall diamond-spear */}
        <path
          d="M92 6L99.5 21.5L92 38L84.5 21.5L92 6Z"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M92 13.5L95.5 21.5L92 30.5L88.5 21.5L92 13.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Left wing */}
        <path
          d="M74 17.5L85.5 23.5L89 35.5L78.5 27.5L74 17.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Right wing */}
        <path
          d="M110 17.5L98.5 23.5L95 35.5L105.5 27.5L110 17.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-14 w-auto shrink-0", className)}
      aria-label="Student Government Associate | Cakrawala"
    >
      <defs>
        <path id={leftArcId} d="M 18 32 A 34 34 0 0 0 50 84" />
        <path id={rightArcId} d="M 60 84 A 34 34 0 0 0 92 32" />
      </defs>

      {/* Top curved text: Student */}
      <text
        x="55"
        y="17"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="600"
        fontFamily="DM Sans, Source Sans 3, sans-serif"
      >
        Student
      </text>

      {/* Left & Right curved text */}
      <text
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="500"
        fontFamily="DM Sans, Source Sans 3, sans-serif"
        letterSpacing="0.4"
      >
        <textPath href={`#${leftArcId}`} startOffset="6%">
          Government
        </textPath>
      </text>
      <text
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="500"
        fontFamily="DM Sans, Source Sans 3, sans-serif"
        letterSpacing="0.4"
      >
        <textPath href={`#${rightArcId}`} startOffset="8%">
          Associate
        </textPath>
      </text>

      {/* SGA Shield */}
      <path
        d="M40 28H70L75 33V48C75 59.5 66.2 67.5 55 67.5C43.8 67.5 35 59.5 35 48V33L40 28Z"
        stroke="#F4F7F7"
        strokeWidth="5.5"
        strokeLinejoin="miter"
      />

      {/* Gold Vertical Divider */}
      <line x1="126" y1="14" x2="126" y2="86" stroke="#E2C15A" strokeWidth="2.2" strokeLinecap="round" />

      {/* Cakrawala 3-Petal Crystal Emblem */}
      <path
        d="M180 20L192 45L180 74L168 45L180 20Z"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M180 32L185.8 45L180 61L174.2 45L180 32Z"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M150 38L169 48.5L175 68L157.5 55L150 38Z"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M210 38L191 48.5L185 68L202.5 55L210 38Z"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
