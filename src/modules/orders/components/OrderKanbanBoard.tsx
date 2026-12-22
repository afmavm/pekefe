"use client";

import React, { useState } from "react";
import { GripVertical, ArrowRight, Eye } from "lucide-react";
import { Order } from "@/context/OrderContext";
import { KANBAN_LANES, type KanbanLaneConfig } from "../utils/orderHelpers";
import { getStatusBadgeStyle, normalizeTrStatus } from "../utils/orderParsers";

interface OrderKanbanBoardProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onStatusDrop: (orderId: string, newStatus: string) => void;
}

function matchLaneForStatus(status: string, lane: KanbanLaneConfig): boolean {
  const norm = normalizeTrStatus(status);
  return lane.statuses.some((s) => normalizeTrStatus(s) === norm || norm.includes(normalizeTrStatus(s)));
}

export function OrderKanbanBoard({ orders, onSelectOrder, onStatusDrop }: OrderKanbanBoardProps) {
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [hoverLaneKey, setHoverLaneKey] = useState<string | null>(null);

  // Her sipariş mutlaka bir kolona yerleşsin (bilinmeyen özel durumlar ilk kolonda görünür kalsın)
  const assignOrdersToLanes = () => {
    const map: Record<string, Order[]> = {};
    KANBAN_LANES.forEach((l) => {
      map[l.key] = [];
    });

    orders.forEach((order) => {
      const matched = KANBAN_LANES.find((lane) => matchLaneForStatus(order.status, lane));
      if (matched) {
        map[matched.key].push(order);
      } else {
        map[KANBAN_LANES[0].key].push(order);
      }
    });

    return map;
  };

  const laneOrdersMap = assignOrdersToLanes();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-500">
        <span>Tüm sipariş durumları 5 operasyonel sütunda toplanır — kartları sürükleyip bırakarak durum değiştirebilirsiniz.</span>
        <span className="text-slate-400">Toplam {orders.length} Sipariş</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {KANBAN_LANES.map((lane) => {
          const laneOrders = laneOrdersMap[lane.key] || [];
          const laneTotal = laneOrders.reduce((s, o) => s + Number(o.amount || 0), 0);
          const isDropTarget = hoverLaneKey === lane.key;

          return (
            <div
              key={lane.key}
              onDragOver={(e) => {
                e.preventDefault();
                if (hoverLaneKey !== lane.key) setHoverLaneKey(lane.key);
              }}
              onDragLeave={() => {
                if (hoverLaneKey === lane.key) setHoverLaneKey(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId = e.dataTransfer.getData("text/plain") || draggedOrderId;
                setHoverLaneKey(null);
                setDraggedOrderId(null);
                if (droppedId) {
                  const sourceOrder = orders.find((o) => o.id === droppedId);
                  if (sourceOrder && sourceOrder.status !== lane.targetStatus) {
                    onStatusDrop(droppedId, lane.targetStatus);
                  }
                }
              }}
              className={`bg-slate-50/90 rounded-2xl p-3 border border-t-4 ${lane.accentClass} flex flex-col gap-3 min-h-[420px] transition-all ${
                isDropTarget
                  ? "border-orange-400 bg-orange-50/40 ring-2 ring-orange-300/60"
                  : "border-slate-200/80"
              }`}
            >
              <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200/80">
                <div>
                  <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider block">
                    {lane.title}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    ₺{laneTotal.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-black border ${lane.badgeClass}`}>
                  {laneOrders.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {laneOrders.map((order) => {
                  const badge = getStatusBadgeStyle(order.status);
                  return (
                    <div
                      key={order.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedOrderId(order.id);
                        e.dataTransfer.setData("text/plain", order.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggedOrderId(null);
                        setHoverLaneKey(null);
                      }}
                      onClick={() => onSelectOrder(order)}
                      className={`bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs hover:border-orange-300 hover:shadow-md transition-all cursor-grab active:cursor-grabbing group ${
                        draggedOrderId === order.id ? "opacity-50 scale-95" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-orange-400 shrink-0" />
                          <span className="font-mono text-[11px] font-black text-slate-700 truncate">
                            #{order.orderNumber}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-black shrink-0 ${
                            order.type === "B2B"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {order.type}
                        </span>
                      </div>

                      <p className="font-bold text-slate-800 text-xs truncate">{order.client}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{order.summary}</p>

                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-50 gap-2">
                        <span className="font-black text-slate-900 text-xs">
                          ₺{Number(order.amount || 0).toLocaleString("tr-TR")}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black border ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {order.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                        <span className="truncate">{order.date}</span>
                        <span className="inline-flex items-center gap-0.5 text-orange-600 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                          <Eye className="w-3 h-3" /> İncele <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}

                {laneOrders.length === 0 && (
                  <div className="h-28 flex flex-col items-center justify-center text-slate-400 text-[11px] font-bold border border-dashed border-slate-200 rounded-xl bg-white/40">
                    <span>Bu aşamada sipariş yok</span>
                    <span className="text-[10px] text-slate-300 mt-0.5">Buraya kart bırakabilirsiniz</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
