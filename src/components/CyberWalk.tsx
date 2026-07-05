import React, { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Shield, Volume2, ArrowUp, ArrowDown, Zap, Trophy, HelpCircle, Heart, Sparkles } from "lucide-react";
import { Trick, DogStats, DogDesign } from "../types";
import {
  playWalkJumpSound,
  playWalkDoubleJumpSound,
  playWalkCrashSound,
  playWalkShieldSound,
  playShockwaveSound,
  playTickSound,
  playSuccessSound
} from "../utils/audio";

interface CyberWalkProps {
  stats: DogStats;
  tricks: Trick[];
  design?: DogDesign;
  onReward: (pointsGained: number, bondGained: number, treatsGained: number) => void;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: "spike" | "laser" | "battery" | "meteor" | "giant_spike" | "drone";
  speed: number;
  passed: boolean;
  vy?: number;
  directionY?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  shape?: "circle" | "sparkle";
}

export default function CyberWalk({ stats, tricks, design, onReward }: CyberWalkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Unlocked Abilities derived from tricks comprehension levels
  const comprehensionOf = (id: string) => {
    return tricks.find((t) => t.id === id)?.comprehension || 0;
  };

  const sitLevel = comprehensionOf("sit");
  const backflipLevel = comprehensionOf("backflip");
  const spinLevel = comprehensionOf("spin");
  const barkLevel = comprehensionOf("bark");

  const canSlide = sitLevel >= 50;
  const canDoubleJump = backflipLevel >= 50;
  const hasShield = spinLevel >= 50;
  const canBarkShockwave = barkLevel >= 50;

    // Game States
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);

  const getThreatLevel = (s: number) => {
    if (s < 120) return { name: "안전 (SAFE)", color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/10" };
    if (s < 280) return { name: "주의 (CAUTION)", color: "text-yellow-400 border-yellow-500/20 bg-yellow-500/10" };
    if (s < 550) return { name: "위험 (WARNING)", color: "text-orange-400 border-orange-500/20 bg-orange-500/10" };
    if (s < 900) return { name: "치명 (DANGER)", color: "text-red-400 border-red-500/20 bg-red-500/10 animate-pulse" };
    return { name: "사이버 헬 (HELL)", color: "text-fuchsia-400 border-fuchsia-500/30 bg-fuchsia-500/20 font-black animate-bounce" };
  };
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem("robo_dog_walk_highscore");
    return saved ? parseInt(saved, 10) : 0;
  });

  const [shockwaveCooldown, setShockwaveCooldown] = useState(0);
  const [shieldActive, setShieldActive] = useState(hasShield);
  const [rewardsEarned, setRewardsEarned] = useState<{ points: number; bond: number; treats: number } | null>(null);

  // Gameplay configuration refs (to prevent React re-render lag during loops)
  const stateRef = useRef({
    playerY: 210,
    playerVelocityY: 0,
    isJumping: false,
    jumpCount: 0,
    isSliding: false,
    slideTimer: 0,
    obstacles: [] as Obstacle[],
    particles: [] as Particle[],
    gameSpeed: 6,
    frameCount: 0,
    score: 0,
    shieldActive: hasShield,
    shockwaveCooldown: 0,
    shockwaveActivePulse: 0, // Visual ripple when shockwave fires
  });

  // Keep shield active updated if hasShield changes
  useEffect(() => {
    stateRef.current.shieldActive = hasShield;
    setShieldActive(hasShield);
  }, [hasShield]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying || isGameOver) return;

      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        triggerJump();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        triggerSlide(true);
      } else if (e.code === "KeyB" || e.code === "KeyS" || e.code === "ShiftLeft") {
        e.preventDefault();
        triggerShockwave();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowDown") {
        triggerSlide(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isPlaying, isGameOver, canSlide, canDoubleJump, canBarkShockwave]);

  // Cooldown timers
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const timer = setInterval(() => {
      if (stateRef.current.shockwaveCooldown > 0) {
        stateRef.current.shockwaveCooldown -= 1;
        setShockwaveCooldown(stateRef.current.shockwaveCooldown);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, isGameOver]);

  const triggerJump = () => {
    const s = stateRef.current;
    if (s.isSliding) return;

    if (!s.isJumping) {
      // First jump
      s.playerVelocityY = -12;
      s.isJumping = true;
      s.jumpCount = 1;
      playWalkJumpSound();
      
      // Emit dust particles on takeoff
      createExplosion(80, 250, "#06b6d4", 10);
    } else if (canDoubleJump && s.jumpCount === 1) {
      // Double jump (Backflip)
      s.playerVelocityY = -11;
      s.jumpCount = 2;
      playWalkDoubleJumpSound();
      
      // Emit beautiful spinning sparks
      createExplosion(80, s.playerY + 20, "#a855f7", 15);
    }
  };

  const triggerSlide = (active: boolean) => {
    if (!canSlide) return;
    const s = stateRef.current;
    if (active && !s.isJumping) {
      s.isSliding = true;
    } else if (!active) {
      s.isSliding = false;
    }
  };

  const triggerShockwave = () => {
    if (!canBarkShockwave || stateRef.current.shockwaveCooldown > 0) return;

    playShockwaveSound();
    stateRef.current.shockwaveCooldown = 5; // 5 seconds cooldown
    setShockwaveCooldown(5);

    // Blast effect active
    stateRef.current.shockwaveActivePulse = 180; // Blast radius

    // Create front particles
    createExplosion(140, stateRef.current.playerY + 20, "#eab308", 20);

    // Destroy nearest obstacle in front of the dog
    stateRef.current.obstacles = stateRef.current.obstacles.map((obs) => {
      const distance = obs.x - 80;
      if (distance > 0 && distance < 250 && obs.type !== "battery") {
        // Explode obstacle!
        createExplosion(obs.x + obs.width / 2, obs.y + obs.height / 2, "#ef4444", 15);
        return { ...obs, passed: true, x: -900 }; // Move far off-screen
      }
      return obs;
    });
  };

  // Create explosion particles helper
  const createExplosion = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      stateRef.current.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 8 - (isPlaying ? 2 : 0),
        vy: (Math.random() - 0.5) * 8,
        size: Math.random() * 4 + 2,
        color,
        alpha: 1,
        decay: Math.random() * 0.03 + 0.01,
      });
    }
  };

  // Start the walk game
  const handleStartGame = () => {
    playTickSound();
    
    // Reset gameplay values
    stateRef.current = {
      playerY: 210,
      playerVelocityY: 0,
      isJumping: false,
      jumpCount: 0,
      isSliding: false,
      slideTimer: 0,
      obstacles: [],
      particles: [],
      gameSpeed: 6.5,
      frameCount: 0,
      score: 0,
      shieldActive: hasShield,
      shockwaveCooldown: 0,
      shockwaveActivePulse: 0,
    };

    setScore(0);
    setShockwaveCooldown(0);
    setShieldActive(hasShield);
    setRewardsEarned(null);
    setIsGameOver(false);
    setIsPlaying(true);
  };

  // Game loop controller
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    let animFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const gameLoop = () => {
      updateGame();
      drawGame(ctx);
      animFrameId = requestAnimationFrame(gameLoop);
    };

    const updateGame = () => {
      const s = stateRef.current;
      s.frameCount++;
      
      // Speed up slowly as the score increases
      s.gameSpeed = 6.5 + Math.floor(s.score / 250) * 0.5;

      // Update Score
      s.score += 1;
      if (s.frameCount % 5 === 0) {
        setScore(Math.floor(s.score / 10));
      }

      // 1. Gravity & Jump physics
      if (s.isJumping) {
        s.playerY += s.playerVelocityY;
        s.playerVelocityY += 0.6; // Gravity constant

        // Landing check
        if (s.playerY >= 210) {
          s.playerY = 210;
          s.isJumping = false;
          s.playerVelocityY = 0;
          s.jumpCount = 0;
        }
      }

      // Double jump rotation particles trail
      if (s.isJumping && s.jumpCount === 2) {
        s.particles.push({
          x: 90,
          y: s.playerY + 20,
          vx: -3,
          vy: (Math.random() - 0.5) * 2,
          size: 3,
          color: "#c084fc",
          alpha: 0.8,
          decay: 0.03,
        });
      }

      // Running particles
      if (!s.isJumping && !s.isSliding && s.frameCount % 4 === 0) {
        s.particles.push({
          x: 75,
          y: 248,
          vx: -s.gameSpeed * 0.5,
          vy: -Math.random() * 2,
          size: Math.random() * 3 + 1,
          color: "#475569",
          alpha: 0.5,
          decay: 0.04,
        });
      }

      // Slide spark trail
      if (s.isSliding && s.frameCount % 2 === 0) {
        s.particles.push({
          x: 80,
          y: 248,
          vx: -s.gameSpeed * 0.8,
          vy: -Math.random() * 3,
          size: Math.random() * 4 + 1,
          color: "#22d3ee",
          alpha: 0.9,
          decay: 0.05,
        });
      }

      // 2. Obstacle Management
      // Spawn obstacles based on rhythm frame pacing - rate speeds up with score
      const spawnInterval = Math.max(48, 90 - Math.floor(s.score / 350) * 8);
      if (s.frameCount % Math.floor(spawnInterval) === 0) {
        const roll = Math.random();
        let type: "spike" | "laser" | "battery" | "meteor" | "giant_spike" | "drone" = "spike";
        let width = 30;
        let height = 30;
        let y = 220; // Default ground spike height
        let vy = 0;
        let directionY = 1;

        if (roll < 0.25) {
          type = "spike";
          width = 24;
          height = 28;
          y = 222;
        } else if (roll < 0.45) {
          // Overhead cyber-laser (needs slide, spawn only if slide unlocked to be fair, or standard high barrier)
          type = "laser";
          width = 16;
          height = 70;
          y = 140; // High up floating laser
        } else if (roll < 0.60) {
          // Giant Spike - extremely difficult ground barrier, requires double jump or precision
          type = "giant_spike";
          width = 46;
          height = 42;
          y = 208;
        } else if (roll < 0.75) {
          // Diagonally falling cyber-meteor!
          type = "meteor";
          width = 24;
          height = 24;
          y = 30; // Starts from high up
          vy = 2.5; // Moves downwards
        } else if (roll < 0.88) {
          // Oscillating air drone!
          type = "drone";
          width = 28;
          height = 24;
          y = 110 + Math.random() * 50;
          vy = 1.6; // Oscillates up and down
          directionY = Math.random() > 0.5 ? 1 : -1;
        } else {
          // Floating Treat Battery to collect
          type = "battery";
          width = 20;
          height = 20;
          y = 160 + Math.random() * 40;
        }

        s.obstacles.push({
          x: 850,
          y,
          width,
          height,
          type,
          speed: s.gameSpeed,
          passed: false,
          vy,
          directionY
        });
      }

      // Update Obstacles position
      s.obstacles = s.obstacles.map((obs) => {
        let newY = obs.y;
        let newDirY = obs.directionY || 1;

        if (obs.type === "meteor") {
          // meteor travels down and left
          newY += (obs.vy || 2.5) * (s.gameSpeed / 6.5);
          // Clamp so it doesn't sink into ground infinitely
          if (newY > 226) {
            newY = 226;
          }
        } else if (obs.type === "drone") {
          // Oscillate up and down between heights 90 and 220
          newY += newDirY * (obs.vy || 1.6);
          if (newY < 90) {
            newY = 90;
            newDirY = 1;
          } else if (newY > 215) {
            newY = 215;
            newDirY = -1;
          }
        }

        return {
          ...obs,
          x: obs.x - (obs.type === "meteor" ? s.gameSpeed * 1.35 : s.gameSpeed), // meteor is 35% faster!
          y: newY,
          directionY: newDirY
        };
      });

      // Remove offscreen obstacles
      s.obstacles = s.obstacles.filter((obs) => obs.x > -50);

      // Decrement pulse wave
      if (s.shockwaveActivePulse > 0) {
        s.shockwaveActivePulse -= 10;
      }

      // 3. Collision Checks
      s.obstacles.forEach((obs) => {
        if (obs.passed) return;

        // Bounding boxes for player
        // Slide reduces height drastically
        const dogWidth = 48;
        const dogHeight = s.isSliding ? 20 : 38;
        const dogX = 80;
        const dogY = s.isSliding ? 230 : s.playerY;

        // Collision Check (AABB)
        const isColliding =
          dogX < obs.x + obs.width &&
          dogX + dogWidth > obs.x &&
          dogY < obs.y + obs.height &&
          dogY + dogHeight > obs.y;

        if (isColliding) {
          if (obs.type === "battery") {
            // Collect battery!
            obs.passed = true;
            obs.x = -100; // remove
            playSuccessSound();
            createExplosion(dogX + 24, dogY + 10, "#eab308", 12);
            
            // Score bonus
            s.score += 250;
            return;
          }

          // Crash obstacle
          if (s.shieldActive) {
            // Spin shield deflects the hit!
            s.shieldActive = false;
            setShieldActive(false);
            obs.passed = true;
            obs.x = -100; // remove
            playWalkShieldSound();
            
            // Spark splash
            createExplosion(dogX + 24, dogY + 15, "#06b6d4", 25);
          } else {
            // Dead!
            handleGameOver();
          }
        }
      });

      // 4. Update particles
      s.particles = s.particles
        .map((p) => {
          return {
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            alpha: p.alpha - p.decay,
          };
        })
        .filter((p) => p.alpha > 0);
    };

    // Draw frame on canvas
    const drawGame = (ctx: CanvasRenderingContext2D) => {
      const s = stateRef.current;
      const width = canvas.width;
      const height = canvas.height;

      // Clear Canvas
      ctx.fillStyle = "#020617"; // dark slate 950
      ctx.fillRect(0, 0, width, height);

      // Draw background horizon glow
      const horizonY = 250;
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#030712");
      gradient.addColorStop(0.6, "#0f172a");
      gradient.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw distant cyber skyscrapers
      ctx.fillStyle = "rgba(15, 23, 42, 0.4)";
      ctx.fillRect(100 - (s.frameCount * 0.2) % 300, 80, 50, 170);
      ctx.fillRect(250 - (s.frameCount * 0.2) % 300, 110, 70, 140);
      ctx.fillRect(480 - (s.frameCount * 0.2) % 300, 60, 60, 190);
      ctx.fillRect(700 - (s.frameCount * 0.2) % 300, 100, 80, 150);

      // Draw moving grid ground lines
      ctx.strokeStyle = "rgba(6, 182, 212, 0.15)";
      ctx.lineWidth = 1;
      const groundOffset = (s.frameCount * s.gameSpeed) % 40;
      for (let x = -groundOffset; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, horizonY);
        ctx.lineTo(x - 100, height);
        ctx.stroke();
      }

      // Draw Ground baseplate
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, horizonY, width, height - horizonY);

      // Draw Glowing cyan neon boundary line
      ctx.strokeStyle = "#06b6d4";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#06b6d4";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset shadow glow

      // Draw Obstacles
      s.obstacles.forEach((obs) => {
        ctx.shadowBlur = 10;
        if (obs.type === "spike") {
          ctx.fillStyle = "#ea580c"; // neon orange spike
          ctx.shadowColor = "#ea580c";
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width / 2, obs.y);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
        } else if (obs.type === "giant_spike") {
          ctx.fillStyle = "#dc2626"; // neon blood red giant spikes
          ctx.shadowColor = "#ef4444";
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width * 0.3, obs.y);
          ctx.lineTo(obs.x + obs.width * 0.5, obs.y + obs.height * 0.45);
          ctx.lineTo(obs.x + obs.width * 0.7, obs.y - 4);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();

          // yellow glowing highlight core line
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(obs.x + 3, obs.y + obs.height - 2);
          ctx.lineTo(obs.x + obs.width * 0.3, obs.y + 4);
          ctx.lineTo(obs.x + obs.width * 0.5, obs.y + obs.height * 0.45 + 2);
          ctx.lineTo(obs.x + obs.width * 0.7, obs.y);
          ctx.lineTo(obs.x + obs.width - 3, obs.y + obs.height - 2);
          ctx.stroke();
        } else if (obs.type === "meteor") {
          ctx.fillStyle = "#ec4899"; // Cyber pink meteor
          ctx.shadowColor = "#f43f5e";
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2);
          ctx.fill();

          // Outer bright fire flare shape
          ctx.fillStyle = "#ea580c";
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.width, obs.y + obs.height / 2);
          ctx.quadraticCurveTo(obs.x + obs.width * 1.5, obs.y - 2, obs.x + obs.width * 1.8, obs.y - 12);
          ctx.quadraticCurveTo(obs.x + obs.width * 1.1, obs.y + obs.height * 0.8, obs.x, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();

          // Glowing internal gold power core
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 3, 0, Math.PI * 2);
          ctx.fill();

          // Release fire particles trailing behind
          if (s.frameCount % 4 === 0) {
            s.particles.push({
              x: obs.x + obs.width,
              y: obs.y + obs.height / 2 - Math.random() * 8,
              vx: s.gameSpeed * 0.3 + Math.random() * 1.5,
              vy: -0.5 - Math.random() * 1.5,
              size: Math.random() * 3.5 + 1.5,
              color: "#f43f5e",
              alpha: 0.9,
              decay: 0.04
            });
          }
        } else if (obs.type === "drone") {
          ctx.fillStyle = "#c084fc"; // purple hover laser drone
          ctx.shadowColor = "#a855f7";
          
          // Side jet wings
          ctx.fillRect(obs.x - 4, obs.y + 6, obs.width + 8, 3);
          
          // Center body chassis
          ctx.beginPath();
          ctx.roundRect(obs.x, obs.y + 2, obs.width, obs.height - 6, 4);
          ctx.fill();

          // Draw spinning green shield energy rotor
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(obs.x - 2, obs.y + 2);
          ctx.lineTo(obs.x + obs.width + 2, obs.y + 2 + Math.sin(s.frameCount * 0.5) * 4);
          ctx.stroke();

          // Glowing red laser eye
          ctx.fillStyle = s.frameCount % 16 < 8 ? "#ef4444" : "#451a03";
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.type === "laser") {
          ctx.fillStyle = "#ef4444"; // red warning laser gate
          ctx.shadowColor = "#ef4444";
          
          // Draw top post anchor
          ctx.fillStyle = "#334155";
          ctx.fillRect(obs.x - 4, obs.y, obs.width + 8, 8);
          
          // Draw laser line
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
          ctx.fillRect(obs.x + obs.width / 2 - 2, obs.y + 8, 4, obs.height - 8);

          // Top hazard yellow glow ring
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + 4, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.type === "battery") {
          ctx.fillStyle = "#eab308"; // gold battery
          ctx.shadowColor = "#eab308";
          
          // Draw cute energy bolt symbol box
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
          
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.moveTo(obs.x + 12, obs.y + 4);
          ctx.lineTo(obs.x + 6, obs.y + 11);
          ctx.lineTo(obs.x + 10, obs.y + 11);
          ctx.lineTo(obs.x + 8, obs.y + 16);
          ctx.lineTo(obs.x + 14, obs.y + 9);
          ctx.lineTo(obs.x + 10, obs.y + 9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.shadowBlur = 0; // reset
      });

      // Draw Bark Shockwave Visual Ring Ripple
      if (s.shockwaveActivePulse > 0) {
        ctx.strokeStyle = "rgba(234, 179, 8, 0.4)";
        ctx.lineWidth = 6;
        ctx.shadowColor = "#eab308";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(80 + 24, s.playerY + 20, s.shockwaveActivePulse, -Math.PI / 3, Math.PI / 3);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Draw Particles
      s.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Animated Player Robotic Dog
      const dogX = 80;
      const dogY = s.isSliding ? 230 : s.playerY;
      
      ctx.save();
      // Rotate effect when doing backflip double jump
      if (s.isJumping && s.jumpCount === 2) {
        ctx.translate(dogX + 24, s.playerY + 18);
        ctx.rotate((s.frameCount * 0.15) % (Math.PI * 2));
        ctx.translate(-(dogX + 24), -(s.playerY + 18));
      }

      // 1. Torso Chassis
      const torsoW = 44;
      const torsoH = s.isSliding ? 14 : 26;
      ctx.fillStyle = design?.secondaryColor || "#64748b"; // cyber metal secondary
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(dogX, dogY + 8, torsoW, torsoH, 6);
      ctx.fill();
      ctx.stroke();

      // Core Power cell side design
      ctx.fillStyle = s.shieldActive ? "rgba(6, 182, 212, 0.8)" : (design?.glowColor || "#0284c7");
      ctx.fillRect(dogX + 12, dogY + (s.isSliding ? 11 : 14), 20, s.isSliding ? 6 : 10);

      // 2. Legs (animated movement)
      const legCycle = Math.sin(s.frameCount * 0.2) * 8;
      ctx.fillStyle = design?.darkColor || "#334155"; // cyber metal dark color
      
      if (s.isJumping) {
        // Legs tucked under
        ctx.fillRect(dogX + 6, dogY + torsoH + 4, 6, 8);
        ctx.fillRect(dogX + torsoW - 12, dogY + torsoH + 4, 6, 8);
      } else if (s.isSliding) {
        // Flat horizontal slider feet
        ctx.fillRect(dogX + 2, dogY + torsoH + 6, 10, 4);
        ctx.fillRect(dogX + torsoW - 12, dogY + torsoH + 6, 10, 4);
      } else {
        // Normal running legs stride cycle
        ctx.fillRect(dogX + 6, dogY + torsoH + 6, 6, 10 + legCycle);
        ctx.fillRect(dogX + torsoW - 12, dogY + torsoH + 6, 6, 10 - legCycle);
      }

      // 3. Cyber Head
      const headX = dogX + 28;
      const headY = s.isSliding ? dogY - 4 : dogY - 14;
      ctx.fillStyle = design?.primaryColor || "#475569"; // cyber metal primary
      ctx.beginPath();
      ctx.roundRect(headX, headY, 24, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing LED Eye Screen
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(headX + 8, headY + 3, 14, 7);

      // Glowing cyan cyber eye dots
      ctx.fillStyle = s.isSliding ? "#10b981" : (design?.glowColorHex || "#22d3ee");
      ctx.beginPath();
      ctx.arc(headX + 13, headY + 6, 2, 0, Math.PI * 2);
      ctx.arc(headX + 18, headY + 6, 2, 0, Math.PI * 2);
      ctx.fill();

      // Draw Accessories on Running Dog head
      if (design?.accessory === "goggles") {
        ctx.fillStyle = "rgba(249, 115, 22, 0.55)";
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(headX + 6, headY + 2, 16, 8, 2);
        ctx.fill();
        ctx.stroke();
      } else if (design?.accessory === "halo") {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(headX + 12, headY - 4, 7, 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (design?.accessory === "ribbon") {
        ctx.fillStyle = "#ec4899";
        ctx.strokeStyle = "#be185d";
        ctx.lineWidth = 1;
        // Left bow
        ctx.beginPath();
        ctx.moveTo(headX + 5, headY + 1);
        ctx.lineTo(headX + 1, headY - 3);
        ctx.lineTo(headX + 1, headY + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Right bow
        ctx.beginPath();
        ctx.moveTo(headX + 5, headY + 1);
        ctx.lineTo(headX + 9, headY - 3);
        ctx.lineTo(headX + 9, headY + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Center knot
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.arc(headX + 5, headY + 1, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (design?.accessory === "horns") {
        ctx.fillStyle = "#ef4444";
        // Left horn
        ctx.beginPath();
        ctx.moveTo(headX + 4, headY);
        ctx.quadraticCurveTo(headX + 2, headY - 6, headX - 1, headY - 5);
        ctx.quadraticCurveTo(headX + 2, headY - 2, headX + 4, headY);
        ctx.fill();
        // Right horn
        ctx.beginPath();
        ctx.moveTo(headX + 14, headY);
        ctx.quadraticCurveTo(headX + 16, headY - 6, headX + 19, headY - 5);
        ctx.quadraticCurveTo(headX + 16, headY - 2, headX + 14, headY);
        ctx.fill();
      } else if (design?.accessory === "crown") {
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(headX + 7, headY);
        ctx.lineTo(headX + 5, headY - 5);
        ctx.lineTo(headX + 9, headY - 2);
        ctx.lineTo(headX + 12, headY - 7);
        ctx.lineTo(headX + 15, headY - 2);
        ctx.lineTo(headX + 19, headY - 5);
        ctx.lineTo(headX + 17, headY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Cute Antenna tail
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dogX + 4, dogY + 12);
      ctx.lineTo(dogX - 6 - (isPlaying ? Math.sin(s.frameCount * 0.3) * 3 : 0), dogY + 4);
      ctx.stroke();
      
      // Tail LED node
      ctx.fillStyle = s.shieldActive ? "#22d3ee" : (design?.glowColorHex || "#10b981");
      ctx.beginPath();
      ctx.arc(dogX - 6 - (isPlaying ? Math.sin(s.frameCount * 0.3) * 3 : 0), dogY + 4, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 4. Draw Active spin energy shield bubble
      if (s.shieldActive) {
        ctx.strokeStyle = "rgba(34, 211, 238, 0.6)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(dogX + 24, dogY + 16, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    };

    const handleGameOver = () => {
      setIsGameOver(true);
      setIsPlaying(false);
      playWalkCrashSound();

      // Explosion particles of player
      createExplosion(80 + 24, stateRef.current.playerY + 15, "#ef4444", 30);
      createExplosion(80 + 24, stateRef.current.playerY + 15, "#eab308", 20);

      // Calculate gained items
      const finalScore = Math.floor(stateRef.current.score / 10);
      const pointsGained = Math.floor(finalScore / 2.5); // 1 LP per 25 meters
      const bondGained = Math.min(10, Math.floor(finalScore / 50)); // max 10% bond per walk
      const treatsGained = Math.floor(finalScore / 100); // 1 snack per 1000 score

      setRewardsEarned({
        points: pointsGained,
        bond: bondGained,
        treats: treatsGained,
      });

      // Submit actual reward
      onReward(pointsGained, bondGained, treatsGained);

      // Update LocalStorage HighScore
      if (finalScore > highScore) {
        setHighScore(finalScore);
        localStorage.setItem("robo_dog_walk_highscore", finalScore.toString());
      }
    };

    // Run animator frame cycle
    gameLoop();

    return () => cancelAnimationFrame(animFrameId);
  }, [isPlaying, isGameOver]);

  const finalCalculatedScore = score;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col gap-5 overflow-hidden">
      
      {/* Upper bar stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
            <span>🏃‍♂️</span>
            스릴 만점 사이버 산책 (Cyber-Walk)
            <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md font-mono uppercase tracking-wider">
              Geometry Dash Style
            </span>
          </h3>
          <p className="text-xs text-slate-400">훈련받은 특별 기술들을 활용해 역동적인 장애물 경주를 극복하게나!</p>
        </div>

        {/* HighScore display */}
        <div className="flex items-center gap-2.5 bg-slate-950 px-3.5 py-1.5 rounded-xl border border-slate-800 self-stretch sm:self-auto justify-center">
          <Trophy className="text-yellow-400" size={16} />
          <div>
            <p className="text-[9px] text-slate-500 uppercase font-black">최고 산책 거리</p>
            <p className="text-sm font-mono font-extrabold text-yellow-400">{highScore} m</p>
          </div>
        </div>
      </div>

      {/* Synergistic Status panel outlining unlocked stats from training */}
      {!isPlaying && !isGameOver && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Sit check */}
          <div className={`p-2.5 rounded-2xl border flex flex-col justify-between h-20 transition-all ${canSlide ? "bg-cyan-950/15 border-cyan-500/40 text-cyan-200" : "bg-slate-950/40 border-slate-850/60 text-slate-500"}`}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">앉아 (Sit) 훈련 {sitLevel}%</p>
              <h4 className="text-xs font-bold mt-1">슬라이딩 회피 {canSlide ? "🟢 잠금해제" : "🔒 대기"}</h4>
            </div>
            <p className="text-[9px] opacity-75">{canSlide ? "↓ 키: 레이저 밑으로 앉기" : "50% 달성 시 활성"}</p>
          </div>

          {/* Backflip check */}
          <div className={`p-2.5 rounded-2xl border flex flex-col justify-between h-20 transition-all ${canDoubleJump ? "bg-indigo-950/15 border-indigo-500/40 text-indigo-200" : "bg-slate-950/40 border-slate-850/60 text-slate-500"}`}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">공중제비 훈련 {backflipLevel}%</p>
              <h4 className="text-xs font-bold mt-1">공중 더블점프 {canDoubleJump ? "🟢 잠금해제" : "🔒 대기"}</h4>
            </div>
            <p className="text-[9px] opacity-75">{canDoubleJump ? "↑ 2단 점프: 공중제비 도약" : "50% 달성 시 활성"}</p>
          </div>

          {/* Spin check */}
          <div className={`p-2.5 rounded-2xl border flex flex-col justify-between h-20 transition-all ${hasShield ? "bg-teal-950/15 border-teal-500/40 text-teal-200" : "bg-slate-950/40 border-slate-850/60 text-slate-500"}`}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">돌아 (Spin) 훈련 {spinLevel}%</p>
              <h4 className="text-xs font-bold mt-1">나노 배리어 보호막 {hasShield ? "🟢 자동 가동" : "🔒 대기"}</h4>
            </div>
            <p className="text-[9px] opacity-75">{hasShield ? "장애물 충돌 1회 완전 무효" : "50% 달성 시 활성"}</p>
          </div>

          {/* Bark check */}
          <div className={`p-2.5 rounded-2xl border flex flex-col justify-between h-20 transition-all ${canBarkShockwave ? "bg-amber-950/15 border-amber-500/40 text-amber-200" : "bg-slate-950/40 border-slate-850/60 text-slate-500"}`}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">짖어 (Bark) 훈련 {barkLevel}%</p>
              <h4 className="text-xs font-bold mt-1">짖기 음파 격파 {canBarkShockwave ? "🟢 잠금해제" : "🔒 대기"}</h4>
            </div>
            <p className="text-[9px] opacity-75">{canBarkShockwave ? "Shift / S 키: 전방 파괴" : "50% 달성 시 활성"}</p>
          </div>
        </div>
      )}

      {/* Main Canvas Area wrapper */}
      <div className="relative w-full aspect-[8/3.5] bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-inner group">
        
        {/* Actual HTML5 Game Canvas */}
        <canvas
          ref={canvasRef}
          width={800}
          height={320}
          className="w-full h-full block"
        />

        {/* 1. START GAME Screen Overlay */}
        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(6,182,212,0.5)] mb-4 animate-bounce">
              🐕
            </div>
            <h4 className="text-lg font-black text-white">스릴 넘치는 사이버 질주를 떠나겠나?</h4>
            <p className="text-xs text-slate-400 max-w-md mt-1 mb-5">
              산책을 오래 완수할수록 많은 **훈련 포인트(LP)**와 **친밀도**를 얻을 수 있네! <br />
              훈련도가 높을수록 강력한 액티브 스킬들이 추가 충전되네.
            </p>

            <button
              onClick={handleStartGame}
              className="bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-extrabold px-8 py-3 rounded-xl transition-all shadow-lg hover:shadow-cyan-500/20 transform hover:scale-105 flex items-center gap-2 cursor-pointer"
            >
              <Play size={16} fill="currentColor" />
              산책 시작 (Start Walk)
            </button>
          </div>
        )}

        {/* 2. LIVE GAMEPLAY Indicators overlaid above the canvas */}
        {isPlaying && (
          <div className="absolute inset-x-0 top-0 p-4 flex justify-between items-center pointer-events-none select-none">
            {/* Realtime distance indicator */}
            <div className="flex items-center gap-2">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-1.5 shadow-md flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest text-[9px]">거리:</span>
                <span className="text-base font-mono font-extrabold text-cyan-400">{score} m</span>
              </div>
              <div className={`border rounded-xl px-3 py-1.5 shadow-md text-[10px] font-extrabold tracking-wider transition-all duration-300 ${getThreatLevel(score).color}`}>
                위험도: {getThreatLevel(score).name}
              </div>
            </div>

            {/* Quick Skills feedback HUD */}
            <div className="flex gap-2">
              {/* Shield active check */}
              {hasShield && (
                <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 text-xs font-bold transition-opacity ${shieldActive ? "bg-teal-950/80 border-teal-500/50 text-teal-400" : "bg-slate-950/80 border-slate-900 text-slate-600 opacity-40"}`}>
                  <Shield size={13} />
                  <span>배리어 {shieldActive ? "ON" : "OFF"}</span>
                </div>
              )}

              {/* Bark blast cooldown check */}
              {canBarkShockwave && (
                <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 text-xs font-bold ${shockwaveCooldown > 0 ? "bg-slate-950/80 border-slate-900 text-slate-500" : "bg-amber-950/80 border-amber-500/50 text-amber-400"}`}>
                  <Volume2 size={13} />
                  <span>음파 짖기 {shockwaveCooldown > 0 ? `${shockwaveCooldown}초` : "READY"}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. GAME OVER Screen Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-10 animate-fade-in">
            <span className="text-4xl mb-2">💥</span>
            <h4 className="text-xl font-black text-rose-500">지정 장애물 충돌 감지! (CRASH)</h4>
            <p className="text-xs text-slate-400 mt-1 mb-4">안전 시스템 작동으로 산책 모드를 긴급 복귀했습니다.</p>

            {/* Score statistics */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl grid grid-cols-2 md:grid-cols-4 gap-4 mb-5 max-w-lg w-full">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">산책 거리</p>
                <p className="text-base font-mono font-black text-cyan-400">{finalCalculatedScore} m</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">포인트 획득</p>
                <p className="text-base font-mono font-black text-amber-400">+{rewardsEarned?.points} LP</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">교감(친밀도) 보상</p>
                <p className="text-base font-mono font-black text-rose-400">+{rewardsEarned?.bond}%</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">간식 주획</p>
                <p className="text-base font-mono font-black text-orange-400">+{rewardsEarned?.treats} 개</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleStartGame}
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                즉시 재도전
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch/Button inputs panel below the screen for perfect accessibility */}
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Onscreen controls guidance helper */}
        <div className="text-xs text-slate-500 flex items-center gap-2">
          <HelpCircle size={14} />
          <span>
            <strong>조작법:</strong> 스페이스바/↑ (점프) | {canSlide ? "↓ (슬라이딩)" : "↓ (슬라이딩 잠금)"} | {canBarkShockwave ? "Shift/S/B (음파 공격)" : "Shift (음파 공격 잠금)"}
          </span>
        </div>

        {/* On-screen control buttons for quick click/tap response */}
        <div className="flex gap-2.5 self-stretch md:self-auto">
          {/* JUMP trigger button */}
          <button
            onMouseDown={(e) => { e.preventDefault(); triggerJump(); }}
            onTouchStart={(e) => { e.preventDefault(); triggerJump(); }}
            disabled={!isPlaying}
            className="flex-1 md:flex-none bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white py-2.5 px-5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed select-none"
          >
            <ArrowUp size={14} />
            <span>점프 / 2단 점프</span>
          </button>

          {/* SLIDE trigger button */}
          <button
            onMouseDown={(e) => { e.preventDefault(); triggerSlide(true); }}
            onMouseUp={(e) => { e.preventDefault(); triggerSlide(false); }}
            onTouchStart={(e) => { e.preventDefault(); triggerSlide(true); }}
            onTouchEnd={(e) => { e.preventDefault(); triggerSlide(false); }}
            disabled={!isPlaying || !canSlide}
            className={`flex-1 md:flex-none py-2.5 px-5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 select-none ${
              !isPlaying || !canSlide
                ? "bg-slate-800 text-slate-600 cursor-not-allowed"
                : "bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
            }`}
          >
            <ArrowDown size={14} />
            <span>앉기 (슬라이딩)</span>
          </button>

          {/* SHOCKWAVE bark blast button */}
          <button
            onMouseDown={(e) => { e.preventDefault(); triggerShockwave(); }}
            onTouchStart={(e) => { e.preventDefault(); triggerShockwave(); }}
            disabled={!isPlaying || !canBarkShockwave || shockwaveCooldown > 0}
            className={`flex-1 md:flex-none py-2.5 px-5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 select-none ${
              !isPlaying || !canBarkShockwave || shockwaveCooldown > 0
                ? "bg-slate-800 text-slate-600 cursor-not-allowed"
                : "bg-amber-600 hover:bg-amber-500 text-white cursor-pointer"
            }`}
          >
            <Volume2 size={14} />
            <span>음파 파괴 {shockwaveCooldown > 0 ? `(${shockwaveCooldown}s)` : ""}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
