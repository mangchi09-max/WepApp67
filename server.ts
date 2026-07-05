import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API successfully initialized on server.");
  } catch (error) {
    console.error("Failed to initialize Gemini API:", error);
  }
} else {
  console.warn("GEMINI_API_KEY is not defined. AI Features will run in smart fallback mode.");
}

// 1. API Endpoint: Create a customized robotic dog trick
app.post("/api/custom-trick", async (req, res) => {
  const { commandText } = req.body;

  if (!commandText || typeof commandText !== "string" || commandText.trim() === "") {
    return res.status(400).json({ error: "올바른 트릭 명령어를 입력해주세요." });
  }

  // Fallback offline generator if Gemini isn't available
  if (!ai) {
    const fallbackTricks: Record<string, any> = {
      "댄스": {
        name: "사이버 테크노 댄스",
        description: "현란하게 한 바퀴 도는 테크노 댄스 동작입니다. 우측 앞발을 가볍게 털며 리듬을 탑니다.",
        sequence: ["spin", "shake", "spin", "bark"],
        dialogue: "♬ 비트 주세요! 멍멍!"
      },
      "인사": {
        name: "공손한 폴더 인사",
        description: "최첨단 예의 범절 모듈을 가동하여 일어섰다가 정중히 앉아 고개를 흔듭니다.",
        sequence: ["stand", "sit", "shake"],
        dialogue: "반갑습니다 휴먼! 왈!"
      },
      "레이저": {
        name: "울트라 아이-레이저 발사",
        description: "눈의 LED 출력을 최대로 높여 가상의 열선을 발사합니다. 시전 후 과열로 잠시 짖어 열을 식힙니다.",
        sequence: ["bark", "spin", "backflip"],
        dialogue: "피융- 피융-! (과열 경고: 왈!)"
      }
    };

    const matchedKey = Object.keys(fallbackTricks).find(key => commandText.includes(key));
    const result = matchedKey ? fallbackTricks[matchedKey] : {
      name: `${commandText.trim()} 트릭`,
      description: `입력해주신 '${commandText.trim()}' 동작을 훈련하기 위한 최적의 메카니컬 시퀀스입니다.`,
      sequence: ["shake", "bark", "backflip", "sit"],
      dialogue: `[${commandText.trim()} 가동!] 삐리릭!`
    };

    return res.json({ result, isFallback: true });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `사용자가 로봇개에게 가르치고 싶어하는 커스텀 트릭 명령어: "${commandText}"
이 명령어를 바탕으로 로봇개가 수행할 멋지고 귀여우며 과학적인 행동 시퀀스를 창작해 주세요.`,
      config: {
        systemInstruction: `당신은 천재 로봇 공학자이자 로봇개 트레이너입니다. 사용자가 제안한 동작을 분석하여, 로봇개의 기본 액션들('sit', 'stand', 'shake', 'bark', 'backflip', 'spin', 'sleep')을 조합한 행동 시퀀스를 생성해야 합니다.
사용자의 의도를 최대한 귀엽고 유머러스하게 해석해 주세요. 예를 들어 '레이저 발사'면 마구 짖거나 백플립을 하는 등의 유쾌한 모션을 조합하면 됩니다. 애니메이션 시퀀스의 길이는 3개에서 6개 사이가 가장 적당합니다.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "커스텀 트릭의 개성 있고 귀여운 한국어 이름 (예: 테크노 사이버 댄스)" },
            description: { type: Type.STRING, description: "이 트릭이 어떤 원리로 동작하는지 설명하는 재치 있는 한국어 문구 (예: 관절 모터를 시계방향으로 급가속하여 공중회전하는 극강의 트릭)" },
            sequence: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "행동 시퀀스 리스트. 허용되는 원소는 오직 'sit', 'stand', 'shake', 'bark', 'backflip', 'spin', 'sleep' 중 하나여야 합니다."
            },
            dialogue: { type: Type.STRING, description: "트릭 동작 수행 시 로봇개 액정에 나타날 깜찍한 대사 (예: '무중력 가동! 왈왈!')" }
          },
          required: ["name", "description", "sequence", "dialogue"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const result = JSON.parse(text);
    return res.json({ result, isFallback: false });
  } catch (error: any) {
    console.error("Gemini custom trick error:", error);
    // Return graceful fallback on error
    return res.json({
      result: {
        name: `${commandText.trim()} 트릭`,
        description: "동작 센서와 AI 모듈을 조합한 시퀀스입니다. 귀엽게 짖으며 회전합니다.",
        sequence: ["bark", "spin", "shake"],
        dialogue: "왈왈! (학습 모드 기동!)"
      },
      isFallback: true,
      error: error.message
    });
  }
});

// 2. API Endpoint: Chat with the AI Coach
app.post("/api/coach-chat", async (req, res) => {
  const { stats, message, history } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "메시지를 입력해주세요." });
  }

  const dogStatsSummary = stats ? `
[현재 로봇개 상태]
- 친밀도 (Bond): ${stats.bondLevel || 0}/100
- 훈련 포인트: ${stats.trainingPoints || 0}
- 보유한 간식: ${stats.treatsCount || 0}
- 주요 명령어 이해도:
  * 앉아 (Sit): ${stats.comprehensions?.sit || 0}%
  * 일어서 (Stand): ${stats.comprehensions?.stand || 0}%
  * 손 (Shake): ${stats.comprehensions?.shake || 0}%
  * 짖어 (Bark): ${stats.comprehensions?.bark || 0}%
  * 돌아 (Spin): ${stats.comprehensions?.spin || 0}%
  * 공중제비 (Backflip): ${stats.comprehensions?.backflip || 0}%
- 커스텀 트릭 개수: ${stats.customTricksCount || 0}개
` : "";

  if (!ai) {
    // Elegant smart offline response
    let reply = "안녕하신가, 훈련사 친구! 사이버독 박사라네. 현재 오프라인 모드로 통신 중이구먼.\n\n";
    if (message.includes("안녕")) {
      reply += "반갑네! 로봇개를 훈련시킬 때는 **긍정 강화 학습**이 핵심이라네. 명령을 내리고 로봇개가 우연히 그 동작을 수행했을 때, 재빠르게 **'클리커'를 누르고 '간식'을 주게!** 그러면 이해도가 쑥쑥 자란다네.";
    } else if (message.includes("간식") || message.includes("배고파")) {
      reply += "간식은 훈련 성취를 자극하는 최고의 나노 전해질 충전기지! 간식을 듬뿍 챙겨 두고, 로봇개가 정답 행동을 보일 때 즉각 피딩해 주시게.";
    } else if (message.includes("공중제비") || message.includes("트릭")) {
      reply += "공중제비(Backflip)처럼 고난도 트릭은 모터 회전 제어 모듈 학습율이 낮아 초기에는 실패 확률(엉뚱한 행동)이 높네. 실패하더라도 끈기를 가지고 올바른 타이밍에 칭찬해주면 결국 100% 마스터할 걸세!";
    } else {
      reply += "로봇개 훈련에 대해 아주 훌륭한 질문을 해주었군! 클릭 타이밍을 기가 막히게 조절하는 것이 가장 중요하다네. 궁금한 게 있다면 언제든 연구실 문을 두드려주게. 왈왈!";
    }
    return res.json({ reply, isFallback: true });
  }

  try {
    const formattedHistory = (history || []).map((h: any) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.text }],
    }));

    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction: `당신은 세계 최고의 로봇개 행동 심리 및 훈련 전문가 '사이버독 박사(Dr. CyberDog)'입니다.
사용자가 자신의 로봇개를 쉽게 훈련시킬 수 있도록 친절하고, 명랑하며, 때로는 엉뚱하고 열정적인 톤(한국어)으로 조언을 해줍니다.
로봇개의 상태 정보가 대화 맥락과 함께 제공됩니다. 이를 참고해 구체적이고 귀여운 맞춤 피드백을 해주세요.
특히 "클리커(Clicker) 트레이닝" 기법을 강조해 주세요: "로봇개가 명령을 따랐을 때 1.5초 이내에 클리커를 누르고 간식을 주어야 뇌의 인공 뉴런 네트워크에 성공 신호가 인코딩됩니다!"
이메지네이션이 가득 찬 로봇 연구자 어조로, 친근하게 해요체를 사용하고 마크다운 문법으로 작성해주세요.`,
      },
      history: [
        ...formattedHistory,
      ],
    });

    const userPrompt = `${dogStatsSummary}
질문: "${message}"`;

    const result = await chat.sendMessage({ message: userPrompt });
    return res.json({ reply: result.text, isFallback: false });
  } catch (error: any) {
    console.error("Gemini coach chat error:", error);
    return res.json({
      reply: "박사님의 전파 송수신 모듈에 잠시 무선 간섭이 발생했네! 하지만 로봇개 훈련은 멈추지 않는 법. 클리커와 간식을 들고 로봇개의 올바른 액션을 잡아보게나!",
      isFallback: true,
      error: error.message
    });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

startServer();
