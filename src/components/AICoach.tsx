import React, { useState, useRef, useEffect } from "react";
import { Send, User, Bot, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { ChatMessage, DogStats, Trick } from "../types";

interface AICoachProps {
  stats: DogStats;
  tricks: Trick[];
  onSuggestTrick: (trickIdea: string) => void;
}

export default function AICoach({ stats, tricks, onSuggestTrick }: AICoachProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "coach",
      text: "오! 반갑네, 젊은 훈련사 친구! 나는 로봇개 행동 심리 연구원 **사이버독 박사(Dr. CyberDog)**라네! 🐾\n\n자네의 스마트 로봇개는 엄청난 인공지능 시냅스를 가지고 있어. 올바른 **클리커 훈련(Clicker Training)** 기법만 마스터하면 어떤 신기한 트릭이든 단숨에 배울 수 있지!\n\n현재 로봇개 상태에 대해 궁금한 점이나, 특별히 가르치고 싶은 트릭이 있다면 언제든 편하게 질문하게나! 왈왈!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const chatHistory = messages.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        text: m.text,
      }));

      // Dog stats summary
      const payloadStats = {
        bondLevel: stats.bondLevel,
        trainingPoints: stats.trainingPoints,
        treatsCount: stats.treatsCount,
        customTricksCount: stats.customTricksCount,
        comprehensions: tricks.reduce((acc, t) => {
          acc[t.id] = t.comprehension;
          return acc;
        }, {} as Record<string, number>),
      };

      const response = await fetch("/api/coach-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stats: payloadStats,
          message: textToSend,
          history: chatHistory,
        }),
      });

      if (!response.ok) throw new Error("서버와의 전파 수신에 실패했네.");
      const data = await response.json();

      const coachMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "coach",
        text: data.reply || "미안하네, 주파수가 혼선되어 목소리가 전해지지 않는군!",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, coachMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: "coach",
        text: "🚨 *치직... 치지직...* 이런! 인공위성 전파 수신 상태가 불안정하군! 하지만 걱정 말게. 로봇개 훈련은 타이밍이 핵심이란 것만 명심하게나! (다시 시도해 보게!)",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestClick = (trickIdea: string) => {
    onSuggestTrick(trickIdea);
  };

  const quickQuestions = [
    { label: "💡 클리커 훈련 팁", q: "클리커 훈련을 잘하는 팁을 가르쳐주세요!" },
    { label: "🎾 친밀도 올리기", q: "로봇개와 친밀도(Bond)를 어떻게 하면 빠르게 높일 수 있나요?" },
    { label: "🚀 추천 트릭", q: "가장 추천하는 재미있는 트릭 아이디어를 주세요!" },
  ];

  return (
    <div className="flex flex-col h-[550px] bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-indigo-900 to-slate-900 border-b border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-400 flex items-center justify-center text-xl">
              👨‍🔬
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 flex items-center gap-1.5">
              사이버독 박사 AI 코치
              <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-400/20 px-1.5 py-0.5 rounded-md uppercase font-mono tracking-wider">
                Dr. CyberDog
              </span>
            </h3>
            <p className="text-xs text-slate-400">실시간 맞춤형 로봇개 훈련 조언</p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/40">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 max-w-[85%] ${m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
          >
            <div
              className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border ${
                m.role === "user"
                  ? "bg-cyan-500/10 border-cyan-400 text-cyan-400"
                  : "bg-indigo-500/10 border-indigo-400 text-indigo-400"
              }`}
            >
              {m.role === "user" ? <User size={15} /> : <Bot size={15} />}
            </div>

            <div
              className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-cyan-600 text-white rounded-tr-none"
                  : "bg-slate-800/90 text-slate-100 border border-slate-700/60 rounded-tl-none shadow-md"
              }`}
            >
              {/* Simplistic formatting helper for bold markdown */}
              {m.text.split("\n\n").map((para, i) => (
                <p key={i} className={i > 0 ? "mt-2" : ""}>
                  {para.split("**").map((part, idx) => {
                    if (idx % 2 === 1) {
                      return <strong key={idx} className="text-cyan-300 font-bold">{part}</strong>;
                    }
                    return part;
                  })}
                </p>
              ))}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 max-w-[85%] mr-auto">
            <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center bg-indigo-500/10 border border-indigo-400 text-indigo-400 animate-spin">
              <RefreshCw size={14} />
            </div>
            <div className="bg-slate-800/60 border border-slate-700/40 text-slate-400 rounded-2xl rounded-tl-none px-4 py-2.5 text-sm flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </span>
              <span>박사님이 데이터 분석 중...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Quick suggestions area */}
      <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex flex-wrap gap-2">
        {quickQuestions.map((qq, index) => (
          <button
            key={index}
            onClick={() => handleSendMessage(qq.q)}
            disabled={loading}
            className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 hover:text-indigo-200 px-2.5 py-1 rounded-full transition-colors cursor-pointer disabled:opacity-50"
          >
            {qq.label}
          </button>
        ))}
      </div>

      {/* Input area */}
      <div className="p-3 bg-slate-900 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="박사님께 질문하기 (예: 훈련 타이밍을 어떻게 맞춰요?)"
            disabled={loading}
            className="flex-1 bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 text-sm px-4 py-2 rounded-xl focus:outline-none focus:border-cyan-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl transition-colors shrink-0 disabled:bg-slate-800 disabled:text-slate-600 cursor-pointer"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
