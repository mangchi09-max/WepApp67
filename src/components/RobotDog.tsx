import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { DogAction, DogDesign } from "../types";

interface RobotDogProps {
  action: DogAction;
  dialogue?: string;
  isPetted: boolean;
  hasBall: boolean;
  design?: DogDesign;
  onAnimationComplete?: () => void;
}

export default function RobotDog({
  action,
  dialogue,
  isPetted,
  hasBall,
  design,
  onAnimationComplete,
}: RobotDogProps) {
  const [particles, setParticles] = useState<{ id: number; type: "heart" | "star" | "zzz" | "sparkle"; x: number; y: number }[]>([]);

  // Periodically generate particles based on state
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (action === "sleep") {
      interval = setInterval(() => {
        setParticles((prev) => [
          ...prev.slice(-10),
          { id: Date.now(), type: "zzz", x: 40 + Math.random() * 20, y: -20 - Math.random() * 20 },
        ]);
      }, 1500);
    } else if (isPetted) {
      interval = setInterval(() => {
        setParticles((prev) => [
          ...prev.slice(-10),
          { id: Date.now(), type: "heart", x: Math.random() * 100 - 50, y: -50 - Math.random() * 30 },
        ]);
      }, 400);
    } else if (action === "laser") {
      interval = setInterval(() => {
        setParticles((prev) => [
          ...prev.slice(-10),
          { id: Date.now(), type: "sparkle", x: 100 + Math.random() * 40, y: -20 + Math.random() * 20 },
        ]);
      }, 200);
    }

    return () => clearInterval(interval);
  }, [action, isPetted]);

  // Clean up old particles
  useEffect(() => {
    if (particles.length > 0) {
      const timer = setTimeout(() => {
        setParticles((prev) => prev.slice(1));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [particles]);

  // Choose eye color based on action
  const getEyeColorAndShape = () => {
    switch (action) {
      case "sleep":
        return { color: design?.glowColorHex || "#4f46e5", shape: "line" }; // shut / dim purple-blue
      case "fail":
        return { color: "#ef4444", shape: "cross" }; // red X's
      case "laser":
        return { color: "#ff2222", shape: "glow" }; // laser red
      case "bark":
      case "backflip":
      case "spin":
        return { color: "#10b981", shape: "star" }; // happy green
      default:
        return { 
          color: design?.glowColorHex || "#38bdf8", 
          shape: design?.eyeShape || "circle" 
        }; // normal cyber-blue
    }
  };

  const eyeConfig = getEyeColorAndShape();

  // Animation variants for Framer Motion
  const dogVariants = {
    idle: {
      y: [0, -5, 0],
      rotate: 0,
      transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
    },
    sit: {
      y: 35,
      rotate: 0,
      transition: { type: "spring", stiffness: 100 },
    },
    stand: {
      y: -10,
      rotate: 0,
      transition: { type: "spring", stiffness: 120 },
    },
    shake: {
      y: 5,
      rotate: -3,
      transition: { duration: 0.5, yrepeat: 1, repeatType: "reverse" as const },
    },
    bark: {
      y: [0, -12, 0, -12, 0],
      rotate: [0, -5, 0, -5, 0],
      transition: { duration: 0.6 },
    },
    backflip: {
      y: [0, -120, 0],
      rotate: [0, 360],
      transition: { duration: 0.8, ease: "easeInOut" },
    },
    spin: {
      rotateY: [0, 360, 720],
      transition: { duration: 0.9, ease: "easeInOut" },
    },
    sleep: {
      y: 40,
      scaleY: 0.9,
      transition: { duration: 1.5 },
    },
    laser: {
      x: [-1, 1, -1, 1, 0],
      transition: { duration: 0.1, repeat: 10 },
    },
    fail: {
      x: [0, -8, 8, -8, 8, 0],
      rotate: [0, -5, 5, -5, 5, 0],
      transition: { duration: 0.5 },
    },
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-80 select-none">
      
      {/* 1. Speech bubble above the dog */}
      <AnimatePresence>
        {(dialogue || action === "fail" || action === "bark") && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.8 }}
            className={`absolute top-0 z-20 px-4 py-2 text-sm font-semibold rounded-2xl shadow-lg border max-w-[240px] text-center ${
              action === "fail"
                ? "bg-red-500 text-white border-red-600"
                : action === "laser"
                ? "bg-amber-500 text-white border-amber-600 animate-pulse"
                : "bg-slate-800 text-cyan-400 border-cyan-500/30"
            }`}
          >
            {action === "fail" ? (
              <span className="flex items-center gap-1 justify-center">
                ❔ 에러: 이해할 수 없는 명령!
              </span>
            ) : action === "bark" && !dialogue ? (
              "왈! 왈! 🐾"
            ) : (
              dialogue
            )}
            
            {/* Speech Bubble Arrow */}
            <div
              className={`absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 border-r border-b ${
                action === "fail"
                  ? "bg-red-500 border-red-600"
                  : action === "laser"
                  ? "bg-amber-500 border-amber-600"
                  : "bg-slate-800 border-cyan-500/30"
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Floating Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <AnimatePresence>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 1, scale: 0.5, x: p.x, y: 120 }}
              animate={{ opacity: 0, y: p.y - 100, scale: 1.2, rotate: Math.random() * 40 - 20 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="absolute left-1/2 -translate-x-1/2 z-10"
            >
              {p.type === "heart" && <span className="text-2xl text-rose-500">❤️</span>}
              {p.type === "zzz" && <span className="text-xl font-bold text-indigo-400 font-mono">Zzz</span>}
              {p.type === "sparkle" && <span className="text-xl text-yellow-400">⚡</span>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 3. Fetch Ball visual */}
      {hasBall && (
        <motion.div
          initial={{ x: -160, y: 80, opacity: 0 }}
          animate={{ x: -60, y: 100, opacity: 1 }}
          className="absolute z-10 text-3xl"
        >
          🎾
        </motion.div>
      )}

      {/* 4. Laser Eye Beams */}
      {action === "laser" && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Laser lines originating from where eyes roughly are */}
          <svg className="w-full h-full absolute inset-0 z-10">
            {/* Left eye laser */}
            <motion.line
              x1="52%"
              y1="40%"
              x2="90%"
              y2="40%"
              stroke="#ff2222"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ strokeWidth: 1 }}
              animate={{ strokeWidth: [4, 8, 4] }}
              transition={{ repeat: Infinity, duration: 0.1 }}
              className="drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]"
            />
            {/* Right eye laser */}
            <motion.line
              x1="57%"
              y1="40%"
              x2="90%"
              y2="40%"
              stroke="#ff2222"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ strokeWidth: 1 }}
              animate={{ strokeWidth: [4, 8, 4] }}
              transition={{ repeat: Infinity, duration: 0.1 }}
              className="drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]"
            />
          </svg>
        </div>
      )}

      {/* 5. The Robot Dog Vector */}
      <motion.div
        variants={dogVariants}
        animate={action}
        initial="idle"
        onAnimationComplete={onAnimationComplete}
        className="w-56 h-56 relative flex items-center justify-center"
      >
        {/* Shadow below the dog */}
        <motion.div
          animate={{
            scale: action === "backflip" ? [1, 0.4, 1] : action === "sleep" ? 1.2 : 1,
            opacity: action === "backflip" ? [0.3, 0.05, 0.3] : 0.3,
          }}
          transition={{ duration: action === "backflip" ? 0.8 : 0.5 }}
          className="absolute bottom-1 left-4 right-4 h-4 bg-black/40 blur-md rounded-full -z-10"
        />

        <svg
          viewBox="0 0 200 200"
          className="w-full h-full drop-shadow-[0_10px_15px_rgba(0,0,0,0.3)]"
        >
          {/* Definitions for gradients and clips */}
          <defs>
             <linearGradient id="cyberMetal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={design?.primaryColor || "#475569"} />
              <stop offset="50%" stopColor={design?.secondaryColor || "#64748b"} />
              <stop offset="100%" stopColor={design?.darkColor || "#334155"} />
            </linearGradient>
            <linearGradient id="neonGlow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={design?.glowColorHex || "#06b6d4"} />
              <stop offset="100%" stopColor={design?.glowColor || "#3b82f6"} />
            </linearGradient>
            <linearGradient id="brassJoint" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>

          {/* BACKGROUND ANTENNA / TAIL */}
          <motion.g
            animate={{
              rotate: action === "sleep" ? -20 : action === "bark" || isPetted ? [10, -10, 10] : [5, -5, 5],
            }}
            transition={{
              duration: isPetted || action === "bark" ? 0.3 : 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ originX: "40px", originY: "110px" }}
          >
            {/* Tail antenna pole */}
            <line x1="40" y1="110" x2="20" y2="70" stroke="#94a3b8" strokeWidth="4" />
            {/* Glowing tail tip tip */}
            <circle
              cx="20"
              cy="70"
              r="7"
              fill={isPetted || action === "bark" ? "#10b981" : (design?.glowColorHex || "#38bdf8")}
              className={isPetted ? "animate-ping" : ""}
            />
          </motion.g>

          {/* BACK LEGS */}
          {/* Back Left Leg */}
          <motion.g
            animate={{
              y: action === "sit" || action === "sleep" ? 15 : action === "stand" ? -5 : 0,
              rotate: action === "sit" ? 30 : 0,
            }}
            style={{ originX: "55px", originY: "130px" }}
          >
            <rect x="45" y="120" width="16" height="45" rx="8" fill="url(#cyberMetal)" opacity="0.8" />
            <circle cx="53" cy="160" r="10" fill="#1e293b" />
          </motion.g>

          {/* Back Right Leg */}
          <motion.g
            animate={{
              y: action === "sit" || action === "sleep" ? 15 : action === "stand" ? -5 : 0,
              rotate: action === "sit" ? 45 : 0,
            }}
            style={{ originX: "75px", originY: "130px" }}
          >
            <rect x="68" y="120" width="16" height="45" rx="8" fill="url(#cyberMetal)" />
            <circle cx="76" cy="160" r="10" fill="#1e293b" />
          </motion.g>

          {/* MAIN CHASSIS (BODY) */}
          <g>
            {/* Robotic torso */}
            <rect x="50" y="90" width="95" height="50" rx="15" fill="url(#cyberMetal)" stroke="#1e293b" strokeWidth="3" />
            
            {/* Glowing side power panel */}
            <motion.rect
              x="65"
              y="102"
              width="65"
              height="26"
              rx="6"
              fill="#0f172a"
              stroke={action === "laser" ? "#ef4444" : (design?.glowColor || "#0284c7")}
              strokeWidth="1.5"
            />
            
            {/* Glowing futuristic grid design */}
            <motion.path
              d="M 70 115 L 125 115 M 85 106 L 105 124"
              stroke={
                action === "sleep"
                  ? "#312e81"
                  : action === "laser"
                  ? "#ff2222"
                  : action === "fail"
                  ? "#ef4444"
                  : (design?.glowColorHex || "#38bdf8")
              }
              strokeWidth="2.5"
              strokeLinecap="round"
              animate={{
                opacity: action === "sleep" ? [0.2, 0.4, 0.2] : [0.7, 1, 0.7],
              }}
              transition={{ repeat: Infinity, duration: 2 }}
            />

            {/* Brass shoulder/hip connectors */}
            <circle cx="65" cy="115" r="7" fill="url(#brassJoint)" />
            <circle cx="125" cy="115" r="7" fill="url(#brassJoint)" />
          </g>

          {/* FRONT LEGS */}
          {/* Front Left Leg */}
          <motion.g
            animate={{
              y: action === "sit" || action === "sleep" ? 22 : action === "stand" ? -5 : 0,
              rotate: action === "shake" ? -60 : 0,
            }}
            style={{ originX: "115px", originY: "130px" }}
          >
            <rect x="105" y="120" width="16" height="45" rx="8" fill="url(#cyberMetal)" opacity="0.8" />
            <circle cx="113" cy="160" r="10" fill="#1e293b" />
          </motion.g>

          {/* Front Right Leg */}
          <motion.g
            animate={{
              y: action === "sit" || action === "sleep" ? 22 : action === "stand" ? -8 : 0,
              rotate: action === "shake" ? -80 : action === "sit" ? -15 : 0,
            }}
            style={{ originX: "135px", originY: "130px" }}
          >
            <rect x="127" y="120" width="16" height="45" rx="8" fill="url(#cyberMetal)" />
            <circle cx="135" cy="160" r="10" fill="#1e293b" />
          </motion.g>

          {/* COLLAR (Futuristic glowing neckband) */}
          <rect x="125" y="80" width="15" height="18" rx="4" fill="#1e293b" transform="rotate(-15, 125, 80)" />
          <motion.rect
            x="129"
            y="82"
            width="7"
            height="14"
            rx="2"
            fill={design?.glowColorHex || "#38bdf8"}
            transform="rotate(-15, 125, 80)"
            animate={{ opacity: action === "sleep" ? 0.3 : [0.6, 1, 0.6] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />

          {/* ROBOTIC HEAD */}
          <motion.g
            animate={{
              y: action === "sit" ? 15 : action === "sleep" ? 25 : action === "stand" ? -5 : 0,
              rotate: action === "bark" ? -15 : action === "shake" ? 10 : action === "fail" ? [0, -10, 10, 0] : 0,
            }}
            style={{ originX: "135px", originY: "80px" }}
          >
            {/* Cyber Ear Left */}
            <motion.path
              d="M 125 50 L 105 25 L 118 45 Z"
              fill="#334155"
              stroke="#1e293b"
              strokeWidth="2"
              animate={{
                rotate: action === "bark" ? 15 : action === "sleep" ? -10 : [0, 5, 0],
              }}
              transition={{ repeat: Infinity, duration: 3 }}
              style={{ originX: "125px", originY: "50px" }}
            />

            {/* Cyber Ear Right */}
            <motion.path
              d="M 148 46 L 168 21 L 155 42 Z"
              fill="url(#cyberMetal)"
              stroke="#1e293b"
              strokeWidth="2"
              animate={{
                rotate: action === "bark" ? -15 : action === "sleep" ? -8 : [0, -5, 0],
              }}
              transition={{ repeat: Infinity, duration: 2.5 }}
              style={{ originX: "148px", originY: "46px" }}
            />

            {/* Head Core */}
            <rect x="115" y="45" width="55" height="45" rx="14" fill="url(#cyberMetal)" stroke="#1e293b" strokeWidth="3" />
            
            {/* Snout/Mouth section */}
            <rect x="150" y="62" width="28" height="22" rx="6" fill="#1e293b" />
            
            {/* Glowing Nose tip */}
            <circle cx="176" cy="69" r="4" fill={design?.glowColorHex || "#38bdf8"} />

            {/* LED Screen Eyes Section */}
            <rect x="130" y="52" width="36" height="15" rx="4" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />

            {/* EYE LEFT */}
            {eyeConfig.shape === "circle" && (
              <circle cx="138" cy="60" r="3.5" fill={eyeConfig.color} />
            )}
            {eyeConfig.shape === "line" && (
              <line x1="134" y1="60" x2="142" y2="60" stroke={eyeConfig.color} strokeWidth="2" strokeLinecap="round" />
            )}
            {eyeConfig.shape === "cross" && (
              <g stroke={eyeConfig.color} strokeWidth="2" strokeLinecap="round">
                <line x1="135" y1="57" x2="141" y2="63" />
                <line x1="141" y1="57" x2="135" y2="63" />
              </g>
            )}
            {eyeConfig.shape === "star" && (
              <polygon
                points="138,55 139,58 142,58 140,60 141,63 138,61 135,63 136,60 134,58 137,58"
                fill={eyeConfig.color}
              />
            )}
            {eyeConfig.shape === "glow" && (
              <circle
                cx="138"
                cy="60"
                r="4"
                fill={eyeConfig.color}
                className="animate-ping"
                style={{ animationDuration: "0.5s" }}
              />
            )}

            {/* EYE RIGHT */}
            {eyeConfig.shape === "circle" && (
              <circle cx="152" cy="60" r="3.5" fill={eyeConfig.color} />
            )}
            {eyeConfig.shape === "line" && (
              <line x1="148" y1="60" x2="156" y2="60" stroke={eyeConfig.color} strokeWidth="2" strokeLinecap="round" />
            )}
            {eyeConfig.shape === "cross" && (
              <g stroke={eyeConfig.color} strokeWidth="2" strokeLinecap="round">
                <line x1="149" y1="57" x2="155" y2="63" />
                <line x1="155" y1="57" x2="149" y2="63" />
              </g>
            )}
            {eyeConfig.shape === "star" && (
              <polygon
                points="152,55 153,58 156,58 154,60 155,63 152,61 149,63 150,60 148,58 151,58"
                fill={eyeConfig.color}
              />
            )}
            {eyeConfig.shape === "glow" && (
              <circle
                cx="152"
                cy="60"
                r="4"
                fill={eyeConfig.color}
                className="animate-ping"
                style={{ animationDuration: "0.5s" }}
              />
            )}

            {/* Mouth / Speaker Grille */}
            <line x1="155" y1="74" x2="168" y2="74" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" />

            {/* ACCESSORY RENDERING */}
            {design?.accessory === "goggles" && (
              <g>
                {/* Cyber orange/yellow stylish visor */}
                <rect x="127" y="49" width="41" height="20" rx="5" fill="rgba(249, 115, 22, 0.45)" stroke="#f97316" strokeWidth="1.5" />
                <path d="M 130 52 L 155 52" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
                {/* Cool lens reflection light */}
                <line x1="160" y1="53" x2="164" y2="65" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
              </g>
            )}
            {design?.accessory === "halo" && (
              <g>
                {/* Floating gold halo ring */}
                <ellipse cx="142.5" cy="30" rx="18" ry="4" fill="none" stroke="#facc15" strokeWidth="2.5" className="drop-shadow-[0_0_4px_rgba(250,204,21,0.8)]" />
                {/* Halo connection beam (very faint/translucent glow) */}
                <line x1="142.5" y1="34" x2="142.5" y2="45" stroke="#facc15" strokeWidth="1" strokeDasharray="2,2" opacity="0.4" />
              </g>
            )}
            {design?.accessory === "ribbon" && (
              <g>
                {/* Pink bow ribbon near the right ear */}
                <path d="M 148 42 L 140 34 L 140 46 Z" fill="#ec4899" stroke="#be185d" strokeWidth="1" />
                <path d="M 154 42 L 162 34 L 162 46 Z" fill="#ec4899" stroke="#be185d" strokeWidth="1" />
                <circle cx="151" cy="42" r="4.5" fill="#f472b6" stroke="#be185d" strokeWidth="1" />
                {/* Ribbon tails hanging down slightly */}
                <path d="M 149 45 L 145 52" stroke="#be185d" strokeWidth="2" strokeLinecap="round" />
                <path d="M 153 45 L 157 52" stroke="#be185d" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
            {design?.accessory === "horns" && (
              <g>
                {/* Neon red devil horns */}
                {/* Left Horn */}
                <path d="M 125 45 Q 120 28 114 30 Q 121 37 129 45" fill="#ef4444" stroke="#991b1b" strokeWidth="1.2" className="drop-shadow-[0_0_3px_rgba(239,68,68,0.7)]" />
                {/* Right Horn */}
                <path d="M 160 45 Q 165 28 171 30 Q 164 37 156 45" fill="#ef4444" stroke="#991b1b" strokeWidth="1.2" className="drop-shadow-[0_0_3px_rgba(239,68,68,0.7)]" />
              </g>
            )}
            {design?.accessory === "crown" && (
              <g>
                {/* Tiny gold crown */}
                <path d="M 132 45 L 129 33 L 136 39 L 142.5 30 L 149 39 L 156 33 L 153 45 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.2" />
                {/* Jewels on crown peaks */}
                <circle cx="129" cy="33" r="1.5" fill="#ef4444" />
                <circle cx="142.5" cy="30" r="1.5" fill="#3b82f6" />
                <circle cx="156" cy="33" r="1.5" fill="#ec4899" />
                {/* Crown base ruby */}
                <rect x="139" y="41" width="7" height="2" fill="#ef4444" />
              </g>
            )}
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}
