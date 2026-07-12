/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Trophy,
  Flame,
  PlusCircle,
  HelpCircle,
  Volume2,
  Cookie,
  Heart,
  RotateCcw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Play
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DogAction, Trick, DogStats, DogDesign } from "./types";
import RobotDog from "./components/RobotDog";
import AICoach from "./components/AICoach";
import CyberWalk from "./components/CyberWalk";
import {
  playClickerSound,
  playTreatSound,
  playSuccessSound,
  playFailSound,
  playLaserSound,
  playBarkSound,
  playTickSound
} from "./utils/audio";

// Initial set of default tricks
const DEFAULT_TRICKS: Trick[] = [
  {
    id: "sit",
    name: "앉아 (Sit)",
    description: "차체를 낮추어 다소곳이 앉는 기본 복종 훈련입니다.",
    comprehension: 20,
    isCustom: false,
    sequence: ["sit"],
    dialogue: "앉았습니다! 왈!"
  },
  {
    id: "stand",
    name: "일어서 (Stand)",
    description: "관절 실린더를 길게 뻗어 늠름하게 기립하는 자세입니다.",
    comprehension: 10,
    isCustom: false,
    sequence: ["stand"],
    dialogue: "우뚝 일어서기! 삐리릭!"
  },
  {
    id: "shake",
    name: "손 (Shake Hands)",
    description: "오른쪽 전방 액추에이터를 가볍게 들어 올려 악수하는 동작입니다.",
    comprehension: 0,
    isCustom: false,
    sequence: ["shake"],
    dialogue: "친하게 지내요 휴먼! 왈!"
  },
  {
    id: "bark",
    name: "짖어 (Bark)",
    description: "목소리 출력 스피커와 전면 주파수 LED를 활성화해 우렁차게 소리냅니다.",
    comprehension: 40,
    isCustom: false,
    sequence: ["bark"],
    dialogue: "멍! 멍-!! 🐾"
  },
  {
    id: "spin",
    name: "돌아 (Spin)",
    description: "좌우 관절 모터를 서로 반대 방향으로 회전해 제자리에서 빙글 돕니다.",
    comprehension: 0,
    isCustom: false,
    sequence: ["spin"],
    dialogue: "빙글빙글 자이로 센서 가동!"
  },
  {
    id: "backflip",
    name: "공중제비 (Backflip)",
    description: "모든 에너지 출력을 순간적으로 점프에 몰아 360도 공중회전하는 최고 난도 트릭입니다.",
    comprehension: 0,
    isCustom: false,
    sequence: ["backflip"],
    dialogue: "무중력 퀀텀 백플립 완료!!"
  }
];

export const DOG_PRESETS: DogDesign[] = [
  {
    id: "classic",
    name: "클래식 사이언 (Classic Cyan)",
    primaryColor: "#475569",
    secondaryColor: "#64748b",
    darkColor: "#334155",
    glowColor: "#0284c7",
    glowColorHex: "#38bdf8",
    eyeShape: "circle",
    accessory: "none",
  },
  {
    id: "crimson",
    name: "크림슨 퓨리 (Crimson Fury)",
    primaryColor: "#451a03",
    secondaryColor: "#5b21b6",
    darkColor: "#1e1b4b",
    glowColor: "#dc2626",
    glowColorHex: "#ef4444",
    eyeShape: "line",
    accessory: "none",
  },
  {
    id: "gold",
    name: "퀀텀 골드 (Quantum Gold)",
    primaryColor: "#171717",
    secondaryColor: "#404040",
    darkColor: "#0a0a0a",
    glowColor: "#d97706",
    glowColorHex: "#fbbf24",
    eyeShape: "star",
    accessory: "none",
  },
  {
    id: "emerald",
    name: "애시드 에메랄드 (Acid Emerald)",
    primaryColor: "#064e3b",
    secondaryColor: "#022c22",
    darkColor: "#021e17",
    glowColor: "#059669",
    glowColorHex: "#10b981",
    eyeShape: "glow",
    accessory: "none",
  },
  {
    id: "plasma",
    name: "솔라 플라즈마 (Solar Plasma)",
    primaryColor: "#78716c",
    secondaryColor: "#d6d3d1",
    darkColor: "#44403c",
    glowColor: "#ea580c",
    glowColorHex: "#f97316",
    eyeShape: "circle",
    accessory: "none",
  },
  {
    id: "vaporwave",
    name: "네온 베이퍼웨이브 (Neon Vaporwave)",
    primaryColor: "#3b0764",
    secondaryColor: "#581c87",
    darkColor: "#2e1065",
    glowColor: "#db2777",
    glowColorHex: "#ec4899",
    eyeShape: "cross",
    accessory: "none",
  }
];

export default function App() {
  // Game States
  const [tricks, setTricks] = useState<Trick[]>(() => {
    const saved = localStorage.getItem("robo_dog_tricks");
    return saved ? JSON.parse(saved) : DEFAULT_TRICKS;
  });

  const [dogDesign, setDogDesign] = useState<DogDesign>(() => {
    const saved = localStorage.getItem("robo_dog_design");
    return saved ? JSON.parse(saved) : DOG_PRESETS[0];
  });

  const [isCustomizing, setIsCustomizing] = useState(false);

  const [stats, setStats] = useState<DogStats>(() => {
    const saved = localStorage.getItem("robo_dog_stats");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...parsed,
        premiumTreatsCount: parsed.premiumTreatsCount ?? 5,
        superTreatsCount: parsed.superTreatsCount ?? 2,
      };
    }
    return {
      bondLevel: 30,
      trainingPoints: 100,
      treatsCount: 15,
      premiumTreatsCount: 5,
      superTreatsCount: 2,
      customTricksCount: 0
    };
  });

  // Current Animation State of Robot Dog
  const [currentAction, setCurrentAction] = useState<DogAction>("idle");
  const [currentDialogue, setCurrentDialogue] = useState<string>("");

  // Interaction Feedback & Clicker training engine states
  const [activeTrickId, setActiveTrickId] = useState<string | null>(null);
  const [isCommandActive, setIsCommandActive] = useState(false);
  const [hasClickedThisTurn, setHasClickedThisTurn] = useState(false);
  const [hasFedThisTurn, setHasFedThisTurn] = useState(false);
  const [trainingFeedback, setTrainingFeedback] = useState<{
    text: string;
    type: "info" | "success" | "warning" | "error";
  }>({
    text: "로봇개에게 명령어를 내려 훈련을 시작하시게! 🐾",
    type: "info"
  });

  // Other activities
  const [isPetted, setIsPetted] = useState(false);
  const [hasBall, setHasBall] = useState(false);

  // Custom Trick creation states
  const [customTrickInput, setCustomTrickInput] = useState("");
  const [isCreatingTrick, setIsCreatingTrick] = useState(false);
  const [trickCreationError, setTrickCreationError] = useState("");

  // Active Tab for Right Column: "train" | "walk" | "coach"
  const [activeRightTab, setActiveRightTab] = useState<"train" | "walk" | "coach">("train");

  const handleWalkReward = (pointsGained: number, bondGained: number, treatsGained: number) => {
    setStats((prev) => {
      let extraPremium = 0;
      let extraSuper = 0;
      if (treatsGained >= 5) {
        extraPremium = Math.floor(treatsGained / 5);
      }
      if (treatsGained >= 10) {
        extraSuper = Math.floor(treatsGained / 10);
      }
      return {
        ...prev,
        trainingPoints: prev.trainingPoints + pointsGained,
        bondLevel: Math.min(100, prev.bondLevel + bondGained),
        treatsCount: prev.treatsCount + treatsGained,
        premiumTreatsCount: (prev.premiumTreatsCount ?? 5) + extraPremium,
        superTreatsCount: (prev.superTreatsCount ?? 2) + extraSuper
      };
    });
  };

  // Save states to LocalStorage
  useEffect(() => {
    localStorage.setItem("robo_dog_tricks", JSON.stringify(tricks));
  }, [tricks]);

  useEffect(() => {
    localStorage.setItem("robo_dog_stats", JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem("robo_dog_design", JSON.stringify(dogDesign));
  }, [dogDesign]);

  // Command execution
  const handleCommand = (trick: Trick) => {
    if (isCommandActive) return;
    playTickSound();

    setIsCommandActive(true);
    setActiveTrickId(trick.id);
    setHasClickedThisTurn(false);
    setHasFedThisTurn(false);

    // Roll for success based on comprehension rate
    const successRoll = Math.random() * 100;
    const isSuccess = successRoll < trick.comprehension || trick.comprehension === 100;

    if (isSuccess) {
      // Success Attempt
      setTrainingFeedback({
        text: `🤖 로봇개가 명령어를 듣고 [${trick.name}] 동작을 수행 중이네! 지금 딱 1.5초 내에 [클리커]를 누르시게!`,
        type: "info"
      });

      // Execute sequence
      executeActionSequence(trick.sequence, trick.dialogue || `이해 완료! ${trick.name}!`);
    } else {
      // Failure Attempt (Chooses a different random action)
      const possibleFailActions: DogAction[] = ["sleep", "bark", "spin", "shake", "fail"];
      const filtered = possibleFailActions.filter((a) => !trick.sequence.includes(a));
      const chosenFail = filtered[Math.floor(Math.random() * filtered.length)];

      setTrainingFeedback({
        text: `⚠️ 앗! 로봇개가 명령어 이해도가 낮아 실수로 엉뚱한 행동을 하려 하네! 이때 클리커를 누르면 잘못 습득하니 주의하게!`,
        type: "warning"
      });

      executeActionSequence([chosenFail], "삐리릭...? (혼란)", true);
    }
  };

  // Run through sequence of states
  const executeActionSequence = async (
    sequence: DogAction[],
    finalDialogue: string,
    isFailAttempt = false
  ) => {
    for (let i = 0; i < sequence.length; i++) {
      const action = sequence[i];
      setCurrentAction(action);
      
      // Specialized sounds for actions
      if (action === "bark") playBarkSound();
      if (action === "laser") playLaserSound();
      if (action === "fail") playFailSound();

      await new Promise((resolve) => setTimeout(resolve, 1200));
    }

    if (!isFailAttempt) {
      setCurrentDialogue(finalDialogue);
    }

    // Command Golden window expires after 2.5 seconds
    setTimeout(() => {
      endCommandTurn();
    }, 2500);
  };

  const endCommandTurn = () => {
    setCurrentAction("idle");
    setCurrentDialogue("");
    setIsCommandActive(false);
    setActiveTrickId(null);
  };

  // CLICKER Action
  const handleTriggerClicker = () => {
    playClickerSound();
    if (!isCommandActive || hasClickedThisTurn) return;

    setHasClickedThisTurn(true);

    // If they clicked clicker while dog was doing correct command
    if (activeTrickId) {
      const activeTrick = tricks.find((t) => t.id === activeTrickId);
      const isSuccessAttempt = currentAction !== "fail" && currentAction !== "sleep"; // check if it was not failure state
      
      if (isSuccessAttempt) {
        setTrainingFeedback({
          text: "🔊 올바른 행동을 마킹했네! 골든 타임이 다 지나기 전에 [간식 주기 🍗]를 눌러 훈련을 완성하게!",
          type: "success"
        });
      } else {
        setTrainingFeedback({
          text: "❌ 앗! 로봇개가 엉뚱한 잘못된 행동을 하고 있을 때 클리커를 누르면 잘못된 버릇이 든다네!",
          type: "error"
        });
      }
    }
  };

  // FEED TREAT Action
  const handleFeedTreat = (treatType: "normal" | "premium" | "super" = "normal") => {
    const isNormal = treatType === "normal";
    const isPremium = treatType === "premium";
    const isSuper = treatType === "super";

    if (isNormal && stats.treatsCount <= 0) {
      playFailSound();
      setTrainingFeedback({
        text: "🍗 일반 간식이 다 떨어졌구먼! 하단 간식 충전소에서 간식을 확보하게나.",
        type: "error"
      });
      return;
    }
    if (isPremium && (stats.premiumTreatsCount ?? 5) <= 0) {
      playFailSound();
      setTrainingFeedback({
        text: "💾 고성능 마이크로칩 간식이 다 떨어졌구먼! 하단 간식 충전소에서 간식을 확보하게나.",
        type: "error"
      });
      return;
    }
    if (isSuper && (stats.superTreatsCount ?? 2) <= 0) {
      playFailSound();
      setTrainingFeedback({
        text: "🦴 특급 골든 바이오 뼈 간식이 다 떨어졌구먼! 하단 간식 충전소에서 간식을 확보하게나.",
        type: "error"
      });
      return;
    }

    playTreatSound();
    
    // Decrement appropriate treat
    setStats((prev) => {
      if (isNormal) {
        return { ...prev, treatsCount: prev.treatsCount - 1 };
      } else if (isPremium) {
        return { ...prev, premiumTreatsCount: (prev.premiumTreatsCount ?? 5) - 1 };
      } else {
        return { ...prev, superTreatsCount: (prev.superTreatsCount ?? 2) - 1 };
      }
    });

    setHasFedThisTurn(true);

    const treatName = isNormal ? "일반 전해질" : isPremium ? "고성능 마이크로칩" : "특급 골든 바이오 뼈";
    const treatEmoji = isNormal ? "🍗" : isPremium ? "💾" : "🦴";

    // Evaluate clicker training timing success
    if (isCommandActive && activeTrickId) {
      const activeTrick = tricks.find((t) => t.id === activeTrickId);
      const isCorrectAction = currentAction !== "fail" && currentAction !== "sleep";

      if (hasClickedThisTurn && isCorrectAction && activeTrick) {
        // Mastered Perfect timing
        if (activeTrick.comprehension === 100) {
          const tpBonus = isNormal ? 10 : isPremium ? 15 : 25;
          const bondBonus = isNormal ? 2 : isPremium ? 3 : 5;
          setTrainingFeedback({
            text: `${treatEmoji} 이미 완벽히 마스터한 트릭이네! 고급 보상으로 교감이 더 굳건해졌군. (+${tpBonus} 훈련 포인트!)`,
            type: "success"
          });
          setStats((prev) => ({
            ...prev,
            trainingPoints: prev.trainingPoints + tpBonus,
            bondLevel: Math.min(100, prev.bondLevel + bondBonus)
          }));
          return;
        }

        // Increase comprehension
        const baseBoost = activeTrick.id === "backflip" ? 15 : 20;
        let boostAmount = baseBoost;
        let tpGain = 30;
        let bondGain = 5;

        if (isPremium) {
          boostAmount = Math.round(baseBoost * 1.5);
          tpGain = 45;
          bondGain = 8;
        } else if (isSuper) {
          boostAmount = Math.round(baseBoost * 2.25);
          tpGain = 75;
          bondGain = 15;
        }

        const nextComprehension = Math.min(100, activeTrick.comprehension + boostAmount);

        setTricks((prevTricks) =>
          prevTricks.map((t) =>
            t.id === activeTrick.id ? { ...t, comprehension: nextComprehension } : t
          )
        );

        setStats((prev) => ({
          ...prev,
          trainingPoints: prev.trainingPoints + tpGain,
          bondLevel: Math.min(100, prev.bondLevel + bondGain)
        }));

        if (nextComprehension === 100) {
          playSuccessSound();
          setTrainingFeedback({
            text: `🎉 축하하네! [${treatName}]의 초고성능 효과로 로봇개가 [${activeTrick.name}] 트릭을 100% 마스터하였네! (+100 포인트 보너스!)`,
            type: "success"
          });
          setStats((prev) => ({
            ...prev,
            trainingPoints: prev.trainingPoints + 100
          }));
        } else {
          setTrainingFeedback({
            text: `👏 완벽한 클리커 피드백 타이밍에 [${treatName}] 보상까지! [${activeTrick.name}] 이해도가 +${boostAmount}% 증가했네! (+${tpGain} 훈련 포인트)`,
            type: "success"
          });
        }
      } else if (!hasClickedThisTurn && isCorrectAction && activeTrick) {
        // Feed without clicking
        const bondBonus = isNormal ? 1 : isPremium ? 2 : 4;
        setTrainingFeedback({
          text: `${treatEmoji} [${treatName}] 간식을 주었지만, 소리 마킹(클리커)을 하지 않아 로봇개가 무엇 때문에 상을 받는지 헷갈려하네!`,
          type: "warning"
        });
        setStats((prev) => ({
          ...prev,
          bondLevel: Math.min(100, prev.bondLevel + bondBonus)
        }));
      } else {
        // Reinforced incorrect behavior
        setTrainingFeedback({
          text: `❌ 앗! 로봇개가 명령어를 틀리게 수행했는데 귀중한 [${treatName}] 보상을 주어 심각한 오버피팅 오류가 걱정되는군!`,
          type: "error"
        });
      }
    } else {
      // Simple petting treat
      const bondBonus = isNormal ? 2 : isPremium ? 4 : 8;
      setStats((prev) => ({
        ...prev,
        bondLevel: Math.min(100, prev.bondLevel + bondBonus)
      }));
      setTrainingFeedback({
        text: `${treatEmoji} [${treatName}] 충전 완료! 로봇개와의 유대가 단단해집니다. (+${bondBonus} 유대감)`,
        type: "success"
      });
    }
  };

  // Petting Activity
  const handlePetDog = () => {
    if (isCommandActive) return;
    playTickSound();
    setIsPetted(true);
    setCurrentAction("shake");
    setCurrentDialogue("헤헤.. 가벼운 브러싱이 참 시원하군요! 🔋");
    
    setStats((prev) => ({
      ...prev,
      bondLevel: Math.min(100, prev.bondLevel + 4),
      trainingPoints: prev.trainingPoints + 5
    }));

    setTimeout(() => {
      setIsPetted(false);
      setCurrentAction("idle");
      setCurrentDialogue("");
    }, 1800);
  };

  // Fetch Activity
  const handleFetch = () => {
    if (isCommandActive) return;
    playTickSound();
    setHasBall(true);
    setCurrentAction("idle");
    setTrainingFeedback({
      text: "🎾 공을 저 멀리 던졌네! 로봇개가 가속 서보 모터를 최대 출력으로 올립니다!",
      type: "info"
    });

    setTimeout(() => {
      setCurrentAction("spin");
      setCurrentDialogue("공을 잡았습니다! 왈왈!");
      playBarkSound();
    }, 1000);

    setTimeout(() => {
      setHasBall(false);
      setCurrentAction("backflip");
      playBarkSound();
    }, 2200);

    setTimeout(() => {
      setCurrentAction("idle");
      setCurrentDialogue("");
      
      const foundPremium = Math.random() < 0.35; // 35% chance to find a premium microchip
      const foundSuper = Math.random() < 0.15; // 15% chance to find a golden bio-bone

      setStats((prev) => ({
        ...prev,
        bondLevel: Math.min(100, prev.bondLevel + 8),
        treatsCount: prev.treatsCount + 2,
        premiumTreatsCount: foundPremium ? (prev.premiumTreatsCount ?? 5) + 1 : (prev.premiumTreatsCount ?? 5),
        superTreatsCount: foundSuper ? (prev.superTreatsCount ?? 2) + 1 : (prev.superTreatsCount ?? 2),
        trainingPoints: prev.trainingPoints + 15
      }));

      const bonusMsg = [
        "일반 간식 2개",
        foundPremium ? "고성능 마이크로칩 1개" : "",
        foundSuper ? "골든 바이오 뼈 1개" : ""
      ].filter(Boolean).join(", ");

      setTrainingFeedback({
        text: `🎾 공놀이 완료! 교감이 돈독해졌으며 보물 탐색 센서가 가동하여 길가에서 [${bonusMsg}]를 발견했네!`,
        type: "success"
      });
    }, 3500);
  };

  // Dispense Normal Treats (50 LP -> +5)
  const handleDispenseNormalTreats = () => {
    if (stats.trainingPoints < 50) {
      playFailSound();
      setTrainingFeedback({
        text: "🔋 훈련 포인트가 부족하네! 로봇개를 잘 훈련하여 포인트를 더 버시게.",
        type: "error"
      });
      return;
    }
    playTreatSound();
    setStats((prev) => ({
      ...prev,
      trainingPoints: prev.trainingPoints - 50,
      treatsCount: prev.treatsCount + 5
    }));
    setTrainingFeedback({
      text: "🔋 50 포인트를 소모해 일반 나노 전해질 간식 5개를 즉각 원격 전송받았네!",
      type: "success"
    });
  };

  // Dispense Premium Treats (120 LP -> +3)
  const handleDispensePremiumTreats = () => {
    if (stats.trainingPoints < 120) {
      playFailSound();
      setTrainingFeedback({
        text: "🔋 훈련 포인트가 부족하네! 고성능 마이크로칩 충전에는 120 포인트가 필요하다네.",
        type: "error"
      });
      return;
    }
    playTreatSound();
    setStats((prev) => ({
      ...prev,
      trainingPoints: prev.trainingPoints - 120,
      premiumTreatsCount: (prev.premiumTreatsCount ?? 5) + 3
    }));
    setTrainingFeedback({
      text: "🔋 120 포인트를 소모해 고성능 마이크로칩 3개를 즉각 원격 전송받았네!",
      type: "success"
    });
  };

  // Dispense Super Treats (250 LP -> +1)
  const handleDispenseSuperTreats = () => {
    if (stats.trainingPoints < 250) {
      playFailSound();
      setTrainingFeedback({
        text: "🔋 훈련 포인트가 부족하네! 특급 골든 바이오 뼈 충전에는 250 포인트가 필요하다네.",
        type: "error"
      });
      return;
    }
    playTreatSound();
    setStats((prev) => ({
      ...prev,
      trainingPoints: prev.trainingPoints - 250,
      superTreatsCount: (prev.superTreatsCount ?? 2) + 1
    }));
    setTrainingFeedback({
      text: "🔋 250 포인트를 소모해 특급 골든 바이오 뼈 1개를 즉각 원격 전송받았네!",
      type: "success"
    });
  };

  // Reset Game
  const handleResetGame = () => {
    if (window.confirm("진짜 모든 훈련 기록을 완전 초기화하고 전면 포맷하겠나?")) {
      playFailSound();
      setTricks(DEFAULT_TRICKS);
      setStats({
        bondLevel: 30,
        trainingPoints: 100,
        treatsCount: 15,
        premiumTreatsCount: 5,
        superTreatsCount: 2,
        customTricksCount: 0
      });
      setTrainingFeedback({
        text: "⚙️ 로봇개 메모리 파티션을 공장 출하 시점으로 깔끔히 밀어버렸네!",
        type: "warning"
      });
      localStorage.removeItem("robo_dog_tricks");
      localStorage.removeItem("robo_dog_stats");
    }
  };

  // Add Custom Trick via Server Gemini API
  const handleCreateCustomTrick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTrickInput.trim()) return;

    playTickSound();
    setIsCreatingTrick(true);
    setTrickCreationError("");

    try {
      const response = await fetch("/api/custom-trick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commandText: customTrickInput })
      });

      if (!response.ok) throw new Error("네트워크 이상으로 트릭 설계 도면을 가져오지 못했네.");
      const data = await response.json();
      
      const resTrick = data.result;

      // Check if trick already exists
      const existing = tricks.find((t) => t.name === resTrick.name);
      if (existing) {
        setTrickCreationError("자네가 이미 등록한 동일한 트릭이 도서관에 있구먼!");
        setIsCreatingTrick(false);
        return;
      }

      const newTrick: Trick = {
        id: `custom-${Date.now()}`,
        name: resTrick.name || `${customTrickInput.trim()} 트릭`,
        description: resTrick.description || "사용자 지정 도면입니다.",
        comprehension: 10, // Starts at 10%
        isCustom: true,
        sequence: resTrick.sequence || ["shake", "bark"],
        dialogue: resTrick.dialogue || "가동 성공!"
      };

      setTricks((prev) => [...prev, newTrick]);
      setStats((prev) => ({
        ...prev,
        customTricksCount: prev.customTricksCount + 1,
        trainingPoints: prev.trainingPoints + 20 // reward for creation
      }));

      playSuccessSound();
      setCustomTrickInput("");
      setTrainingFeedback({
        text: `💡 멋지구먼! AI 엔진이 [${newTrick.name}] 트릭의 관절 동작 시퀀스를 완벽 설계했네! 이제 훈련해서 마스터해보게!`,
        type: "success"
      });
    } catch (err: any) {
      console.error(err);
      setTrickCreationError("AI 트릭 모델 생성 중에 수신 간섭이 생겼구먼. 다시 해 보시게!");
    } finally {
      setIsCreatingTrick(false);
    }
  };

  const handleSuggestCustomTrick = (idea: string) => {
    setCustomTrickInput(idea);
    setActiveRightTab("train");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Upper Title HUD bar */}
      <header className="bg-slate-900 border-b border-slate-800 py-3 px-6 shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)] text-2xl">
              🤖
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                로봇개 훈련 아카데미
                <span className="text-xs font-normal text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded-full border border-cyan-800">
                  v1.2.5
                </span>
              </h1>
              <p className="text-xs text-slate-400">쉽고 혁신적인 인공지능 강화 학습 시뮬레이션</p>
            </div>
          </div>

          {/* HUD Statistics dashboard */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 bg-slate-950/80 p-2 px-4 rounded-xl border border-slate-800">
            {/* Bond level */}
            <div className="flex items-center gap-2">
              <Heart className="text-rose-500 fill-rose-500 animate-pulse" size={18} />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">친밀도 (Bond)</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-rose-400">{stats.bondLevel}%</span>
                  <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="bg-rose-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${stats.bondLevel}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Training points */}
            <div className="flex items-center gap-2">
              <Trophy className="text-amber-400" size={18} />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">훈련 포인트</p>
                <p className="text-sm font-mono font-extrabold text-amber-300">{stats.trainingPoints} LP</p>
              </div>
            </div>

            {/* Treats count */}
            <div className="flex items-center gap-2">
              <Cookie className="text-orange-400 fill-orange-400" size={18} />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">보유 간식</p>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-xs font-mono font-extrabold text-orange-400" title="일반 전해질">{stats.treatsCount}🍗</span>
                  <span className="text-[11px] font-mono font-extrabold text-violet-400" title="마이크로칩">{(stats.premiumTreatsCount ?? 5)}💾</span>
                  <span className="text-[11px] font-mono font-extrabold text-amber-400" title="골든바이오뼈">{(stats.superTreatsCount ?? 2)}🦴</span>
                </div>
              </div>
            </div>

            {/* Mastered Tricks count */}
            <div className="flex items-center gap-2">
              <Flame className="text-cyan-400" size={18} />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">마스터 트릭</p>
                <p className="text-sm font-mono font-extrabold text-cyan-400">
                  {tricks.filter((t) => t.comprehension === 100).length} 개
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body Grid Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Hologram stage and controls (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          
          {/* Virtual Hologram Training Simulator Stage */}
          <div className="relative bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-3xl p-5 overflow-hidden flex flex-col justify-between h-[360px] shadow-2xl group">
            
            {/* Hologram aesthetic grid overlays */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,24,38,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(18,24,38,0.07)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
            <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.5)] pointer-events-none" />
            
            {/* Top Info HUD overlay */}
            <div className="flex justify-between items-center z-10">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-1 rounded-full uppercase font-mono tracking-wider">
                  <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                  Hologram Chamber
                </span>
                
                <button
                  onClick={() => {
                    playTickSound();
                    setIsCustomizing(prev => !prev);
                  }}
                  className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded-full border border-slate-700 cursor-pointer transition-colors z-20 pointer-events-auto"
                >
                  🎨 {isCustomizing ? "훈련 모드로" : "디자인 코디"}
                </button>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                COGNITIVE-CORE: {isCommandActive ? "ACTIVE" : "STANDBY"}
              </span>
            </div>

            {/* Interactive Robot Dog itself */}
            <RobotDog
              action={currentAction}
              dialogue={currentDialogue}
              isPetted={isPetted}
              hasBall={hasBall}
              design={dogDesign}
            />

            {/* Bottom Status feedback display */}
            <div className="z-10 bg-slate-950/90 border border-slate-800 rounded-2xl p-3 flex items-start gap-2.5 shadow-md">
              <div className="mt-0.5 shrink-0">
                {trainingFeedback.type === "success" && (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                )}
                {trainingFeedback.type === "warning" && (
                  <AlertTriangle size={16} className="text-amber-400" />
                )}
                {trainingFeedback.type === "error" && (
                  <AlertTriangle size={16} className="text-rose-400" />
                )}
                {trainingFeedback.type === "info" && (
                  <HelpCircle size={16} className="text-cyan-400 animate-pulse" />
                )}
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {trainingFeedback.text}
              </p>
            </div>

            {/* Customizer Slider Overlay */}
            <AnimatePresence>
              {isCustomizing && (
                <motion.div
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0 }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="absolute inset-x-0 bottom-0 top-12 bg-slate-950/95 border-t border-slate-800 p-4 overflow-y-auto z-30 flex flex-col gap-3 pointer-events-auto"
                >
                  <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                    <h4 className="text-xs font-black text-cyan-400 tracking-wider flex items-center gap-1">
                      <span>🎨</span> 로봇개 외형 연구소 (DESIGN LAB)
                    </h4>
                    <button
                      onClick={() => {
                        playTickSound();
                        setIsCustomizing(false);
                      }}
                      className="text-slate-400 hover:text-white text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                    >
                      닫기 ✕
                    </button>
                  </div>

                  {/* 1. Predefined Preset Skin selection */}
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      1. 통합 스킨 프리셋 (Skin Presets)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {DOG_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            playTickSound();
                            setDogDesign(prev => ({
                              ...p,
                              eyeShape: prev.eyeShape,
                              accessory: prev.accessory
                            }));
                          }}
                          className={`py-1.5 px-2 rounded-xl text-[10px] font-bold border transition-all text-left flex items-center gap-2 cursor-pointer ${
                            dogDesign.id === p.id
                              ? "bg-cyan-500/10 border-cyan-500 text-cyan-400 font-extrabold"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-200"
                          }`}
                        >
                          {/* Color dots */}
                          <div className="flex gap-0.5 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full border border-slate-950" style={{ backgroundColor: p.primaryColor }} />
                            <span className="w-2.5 h-2.5 rounded-full border border-slate-950" style={{ backgroundColor: p.glowColorHex }} />
                          </div>
                          <span className="truncate max-w-full text-[9px] leading-tight">
                            {p.name.split(" ")[0]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. LED Eye Shape Fine Tuning */}
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      2. LED 눈동자 스타일 (LED Eye Shape)
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {([
                        { id: "circle", label: "둥근형", icon: "●" },
                        { id: "line", label: "일자형", icon: "▬" },
                        { id: "cross", label: "크로스", icon: "✖" },
                        { id: "star", label: "스타형", icon: "★" },
                        { id: "glow", label: "글로우", icon: "⚡" }
                      ] as const).map((e) => (
                        <button
                          key={e.id}
                          onClick={() => {
                            playTickSound();
                            setDogDesign(prev => ({ ...prev, eyeShape: e.id }));
                          }}
                          className={`py-1 px-1 rounded-xl text-[9px] border transition-all text-center flex flex-col items-center gap-0.5 cursor-pointer ${
                            dogDesign.eyeShape === e.id
                              ? "bg-cyan-500/15 border-cyan-500 text-cyan-400 font-bold"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-200"
                          }`}
                        >
                          <span className="text-xs">{e.icon}</span>
                          <span>{e.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3. Hats & Accessories */}
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      3. 머리 장식 및 악세서리 (Accessories)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: "none", label: "없음", icon: "❌" },
                        { id: "goggles", label: "고글", icon: "🕶️" },
                        { id: "halo", label: "엔젤 링", icon: "😇" },
                        { id: "ribbon", label: "리본", icon: "🎀" },
                        { id: "horns", label: "악마 뿔", icon: "😈" },
                        { id: "crown", label: "미니 왕관", icon: "👑" }
                      ] as const).map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            playTickSound();
                            setDogDesign(prev => ({ ...prev, accessory: a.id }));
                          }}
                          className={`py-1.5 px-1 rounded-xl text-[9px] border transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
                            dogDesign.accessory === a.id
                              ? "bg-cyan-500/15 border-cyan-500 text-cyan-400 font-bold"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850"
                          }`}
                        >
                          <span className="text-sm">{a.icon}</span>
                          <span className="truncate max-w-full text-[8px] leading-none">{a.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Actions & Training Clicker Deck */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-300 border-b border-slate-800 pb-2">
              실시간 훈련 강화 도구
            </h3>

            {/* Big clicker and treat buttons */}
            <div className="grid grid-cols-2 gap-4">
              
              {/* Clicker button */}
              <button
                onClick={handleTriggerClicker}
                disabled={!isCommandActive || hasClickedThisTurn}
                className={`relative flex flex-col items-center justify-center gap-2 py-4 px-3 rounded-2xl border transition-all duration-300 ${
                  isCommandActive && !hasClickedThisTurn
                    ? "bg-cyan-500/10 border-cyan-500 hover:bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.2)] cursor-pointer text-cyan-400"
                    : "bg-slate-950 border-slate-800 opacity-55 text-slate-500 cursor-not-allowed"
                }`}
              >
                <div className={`p-3 rounded-full ${isCommandActive && !hasClickedThisTurn ? "bg-cyan-500 text-white animate-bounce" : "bg-slate-800"}`}>
                  <Volume2 size={24} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold">클리커 울리기</p>
                  <p className="text-[10px] opacity-70">옳은 행동 소리 마킹</p>
                </div>
                {isCommandActive && !hasClickedThisTurn && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                  </span>
                )}
              </button>

              {/* Treat Dispensing Hub */}
              <div className="flex flex-col gap-1.5 bg-slate-950/40 p-2.5 rounded-2xl border border-slate-800/60 justify-center">
                <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block text-center border-b border-slate-900 pb-1">
                  급여할 간식 클릭 ➔
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {/* Normal treat */}
                  <button
                    onClick={() => handleFeedTreat("normal")}
                    className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-center cursor-pointer ${
                      stats.treatsCount > 0
                        ? "bg-orange-500/10 border-orange-500/30 text-orange-400 hover:bg-orange-500/20 hover:border-orange-400"
                        : "bg-slate-900/50 border-slate-950 text-slate-600 opacity-60"
                    }`}
                  >
                    <span className="text-base">🍗</span>
                    <div className="leading-tight">
                      <p className="text-[9px] font-black">일반</p>
                      <p className="text-[8px] opacity-75 font-mono">{stats.treatsCount}개</p>
                    </div>
                  </button>

                  {/* Premium treat */}
                  <button
                    onClick={() => handleFeedTreat("premium")}
                    className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-center cursor-pointer ${
                      (stats.premiumTreatsCount ?? 5) > 0
                        ? "bg-violet-500/10 border-violet-500/30 text-violet-400 hover:bg-violet-500/20 hover:border-violet-400"
                        : "bg-slate-900/50 border-slate-950 text-slate-600 opacity-60"
                    }`}
                  >
                    <span className="text-base">💾</span>
                    <div className="leading-tight">
                      <p className="text-[9px] font-black">칩</p>
                      <p className="text-[8px] opacity-75 font-mono">{(stats.premiumTreatsCount ?? 5)}개</p>
                    </div>
                  </button>

                  {/* Super treat */}
                  <button
                    onClick={() => handleFeedTreat("super")}
                    className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-center cursor-pointer ${
                      (stats.superTreatsCount ?? 2) > 0
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 hover:border-amber-400"
                        : "bg-slate-900/50 border-slate-950 text-slate-600 opacity-60"
                    }`}
                  >
                    <span className="text-base">Bone</span>
                    <div className="leading-tight">
                      <p className="text-[9px] font-black">골든뼈</p>
                      <p className="text-[8px] opacity-75 font-mono">{(stats.superTreatsCount ?? 2)}개</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Other play activities */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={handlePetDog}
                disabled={isCommandActive}
                className="py-2.5 px-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Heart size={14} className="text-rose-500" />
                쓰다듬기 👋
              </button>
              <button
                onClick={handleFetch}
                disabled={isCommandActive}
                className="py-2.5 px-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <span>🎾</span>
                공놀이 (Fetch)
              </button>
            </div>

            {/* Factory supply line: treat dispenser */}
            <div className="mt-2 bg-slate-950 border border-slate-850 p-3 rounded-2xl flex flex-col gap-2.5">
              <div className="flex items-center gap-2 border-b border-slate-900/80 pb-2">
                <div className="w-7 h-7 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs">
                  🏪
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-300">간식 원격 충전소 (Treat Shop)</h4>
                  <p className="text-[9px] text-slate-500">포인트(LP)를 소모해 고연산 간식을 전송하세.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={handleDispenseNormalTreats}
                  className="flex flex-col items-center justify-center gap-0.5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800/80 transition-all cursor-pointer text-center"
                >
                  <span className="text-[10px] font-bold text-orange-400">일반 🍗 +5</span>
                  <span className="text-[8px] text-slate-500 font-mono">50 LP</span>
                </button>

                <button
                  onClick={handleDispensePremiumTreats}
                  className="flex flex-col items-center justify-center gap-0.5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800/80 transition-all cursor-pointer text-center"
                >
                  <span className="text-[10px] font-bold text-violet-400">칩 💾 +3</span>
                  <span className="text-[8px] text-slate-500 font-mono">120 LP</span>
                </button>

                <button
                  onClick={handleDispenseSuperTreats}
                  className="flex flex-col items-center justify-center gap-0.5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800/80 transition-all cursor-pointer text-center"
                >
                  <span className="text-[10px] font-bold text-amber-400">골든뼈 🦴 +1</span>
                  <span className="text-[8px] text-slate-500 font-mono">250 LP</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Tricks database & Custom Creator & AI Coach Tabs (7 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          
          {/* Action Tabs selection */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-2xl p-1 gap-1">
            <button
              onClick={() => {
                playTickSound();
                setActiveRightTab("train");
              }}
              className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeRightTab === "train"
                  ? "bg-slate-800 text-white border border-slate-700/60 shadow-inner"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Zap size={15} className="text-cyan-400" />
              트릭 훈련
            </button>
            <button
              onClick={() => {
                playTickSound();
                setActiveRightTab("walk");
              }}
              className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeRightTab === "walk"
                  ? "bg-slate-800 text-white border border-slate-700/60 shadow-inner"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>🏃‍♂️</span>
              스릴 만점 산책
            </button>
            <button
              onClick={() => {
                playTickSound();
                setActiveRightTab("coach");
              }}
              className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeRightTab === "coach"
                  ? "bg-slate-800 text-white border border-slate-700/60 shadow-inner"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sparkles size={15} className="text-indigo-400" />
              AI 코치
            </button>
          </div>

          {/* Conditional panels rendering based on Active Tab */}
          <div className="flex-1 min-h-0">
            {activeRightTab === "train" && (
              <div className="space-y-5">
                {/* 1. Tricks List */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-slate-200 flex items-center gap-1.5">
                        <Flame className="text-orange-400" size={16} />
                        훈련 트릭 목록
                      </h3>
                      <p className="text-[10px] text-slate-500">명령어를 내리고 행동하는 즉시 상을 주시게!</p>
                    </div>
                    <button
                      onClick={handleResetGame}
                      title="전체 기록 공장 초기화"
                      className="text-xs text-slate-600 hover:text-rose-400 flex items-center gap-1 transition-colors bg-slate-950 hover:bg-rose-500/10 border border-slate-850 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      포맷 (Reset)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
                    {tricks.map((trick) => {
                      const isMastered = trick.comprehension === 100;
                      return (
                        <div
                          key={trick.id}
                          className={`relative border rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-all ${
                            isMastered
                              ? "bg-cyan-950/20 border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.1)]"
                              : trick.isCustom
                              ? "bg-indigo-950/10 border-indigo-500/25"
                              : "bg-slate-950/60 border-slate-850"
                          }`}
                        >
                          {/* Card Header info */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5">
                                {trick.name}
                                {trick.isCustom && (
                                  <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1 py-0.2 rounded font-mono uppercase">
                                    AI Custom
                                  </span>
                                )}
                              </h4>
                              {isMastered ? (
                                <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-500/30 animate-pulse">
                                  👑 마스터
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400 font-semibold bg-slate-900 px-1.5 py-0.5 rounded-md border border-slate-800">
                                  성공률: {trick.comprehension}%
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 leading-normal line-clamp-2">
                              {trick.description}
                            </p>
                          </div>

                          {/* Comprehension Rate bar indicator */}
                          <div className="space-y-1">
                            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isMastered
                                    ? "bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400"
                                    : trick.comprehension < 30
                                    ? "bg-rose-500"
                                    : trick.comprehension < 80
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{ width: `${trick.comprehension}%` }}
                              />
                            </div>
                          </div>

                          {/* Command trigger button */}
                          <button
                            onClick={() => handleCommand(trick)}
                            disabled={isCommandActive}
                            className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                              isCommandActive
                                ? "bg-slate-900 border border-slate-850 text-slate-600 cursor-not-allowed"
                                : isMastered
                                ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 hover:shadow-[0_0_10px_rgba(6,182,212,0.3)] cursor-pointer"
                                : "bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                            }`}
                          >
                            <Play size={12} fill="currentColor" />
                            명령 가동 (Command)
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Custom Trick Maker Section */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg">
                  <h3 className="text-sm font-black text-slate-200 flex items-center gap-1.5 mb-2">
                    <Sparkles className="text-indigo-400" size={16} />
                    가상의 로봇개 AI 커스텀 트릭 설계
                  </h3>
                  <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                    로봇개에게 자네가 만들고 싶은 상상 속의 행동을 말해주게! AI 엔진이 관절 모터 시퀀스('sit', 'stand', 'shake', 'bark', 'backflip', 'spin', 'sleep')를 최적으로 가상 설계해 줄 걸세.
                  </p>

                  <form onSubmit={handleCreateCustomTrick} className="flex gap-2">
                    <input
                      type="text"
                      value={customTrickInput}
                      onChange={(e) => setCustomTrickInput(e.target.value)}
                      placeholder="예시: 마이클잭슨처럼 뒤로 춤추기, 화나서 연속 레이저 발사"
                      disabled={isCreatingTrick}
                      className="flex-1 bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!customTrickInput.trim() || isCreatingTrick}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed shrink-0 flex items-center gap-1"
                    >
                      {isCreatingTrick ? "설계 중..." : "설계 가동 💡"}
                    </button>
                  </form>
                  {trickCreationError && (
                    <p className="text-xs text-rose-400 font-bold mt-2 flex items-center gap-1">
                      ⚠️ {trickCreationError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeRightTab === "walk" && (
              <CyberWalk
                stats={stats}
                tricks={tricks}
                design={dogDesign}
                onReward={handleWalkReward}
              />
            )}

            {activeRightTab === "coach" && (
              <AICoach
                stats={stats}
                tricks={tricks}
                onSuggestTrick={handleSuggestCustomTrick}
              />
            )}
          </div>
        </section>
      </main>

      {/* Humble Footer info */}
      <footer className="bg-slate-950 py-6 text-center border-t border-slate-900 mt-auto text-xs text-slate-600">
        <p className="max-w-7xl mx-auto px-4 leading-relaxed">
          로봇개 훈련 아카데미는 자율주행 모터 실시간 피드백 및 강화 학습 시스템을 가상 구현한 웹 앱입니다. <br />
          Dr. CyberDog의 조언에 귀를 기울이고 정교한 클리커 타이밍 훈련을 완수하세요.
        </p>
      </footer>
    </div>
  );
}
