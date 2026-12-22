"use client";

import React, { useState } from "react";
import { Sparkles, X, Send, Bot } from "lucide-react";
import { queryOrdersAiCopilotAction } from "../server/erpOrderActions";
import type { OrderMetricsData } from "./OrderMetricsGrid";

interface OrderAiCopilotProps {
  metrics: OrderMetricsData;
  hasBulkSelection: boolean;
}

export function OrderAiCopilot({ metrics, hasBulkSelection }: OrderAiCopilotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiTyping, setAiTyping] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "ai"; text: string }>>([
    {
      role: "ai",
      text: "Merhaba! Ben PEKEFE ERP Sipariş Asistanı. Canlı bekleyen havaleler, B2B cari riskler, kritik stoklar ve sevkiyat durumu hakkında soru sorabilirsiniz.",
    },
  ]);

  const submitQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || aiTyping) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setAiInput("");
    setAiTyping(true);

    try {
      const res = await queryOrdersAiCopilotAction(q, {
        totalOrders: metrics.totalCount,
        pendingCount: metrics.pendingTransfers,
        inProgressCount: metrics.processing + metrics.shipped,
        completedCount: Math.max(0, metrics.totalCount - metrics.processing - metrics.shipped),
        totalVolume: metrics.totalVolume,
        b2bCount: metrics.b2bCount,
        b2cCount: metrics.b2cCount,
      });
      setMessages((prev) => [...prev, { role: "ai", text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "Canlı ERP verisine erişilirken geçici bir sorun oluştu." },
      ]);
    } finally {
      setAiTyping(false);
    }
  };

  // Toplu seçim çubuğu açıkken çakışmayı önlemek için yukarı kaydır
  const bottomOffsetClass = hasBulkSelection ? "bottom-24 sm:bottom-24" : "bottom-5 sm:bottom-6";

  return (
    <div className={`fixed ${bottomOffsetClass} right-5 sm:right-6 z-40 transition-all duration-200`}>
      {isOpen ? (
        <div className="w-[340px] sm:w-[370px] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-slate-900 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-tr from-amber-500 to-orange-500 rounded-xl">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-black tracking-tight">Canlı ERP AI Copilot</p>
                <p className="text-[10px] text-slate-400">Canlı sipariş, cari ve stok sorgulama</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="h-[260px] overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/50">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl p-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-orange-600 text-white rounded-br-none shadow-sm font-semibold"
                      : "bg-white text-slate-700 border border-slate-100 rounded-bl-none shadow-xs"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {aiTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-100 rounded-2xl px-3 py-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-bounce" />
                  <span>Veritabanı analiz ediliyor...</span>
                </div>
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar">
            {["Geciken / acil sevkler?", "B2B cari riskler", "Canlı ciro ve kritik stok"].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => submitQuestion(cmd)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-bold text-slate-600 hover:border-orange-300 hover:text-orange-600 whitespace-nowrap cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(aiInput);
            }}
            className="p-3 bg-white border-t border-slate-100 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Sipariş, risk veya stok sor..."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-orange-500/20 outline-none"
            />
            <button
              type="submit"
              disabled={!aiInput.trim() || aiTyping}
              className="p-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-12 h-12 rounded-2xl bg-slate-900 text-white shadow-xl flex items-center justify-center hover:scale-105 hover:bg-slate-800 transition-all group border border-slate-700 cursor-pointer"
          title="Canlı ERP AI Copilot"
        >
          <Bot className="w-5 h-5 text-amber-400 group-hover:rotate-6 transition-transform" />
        </button>
      )}
    </div>
  );
}
