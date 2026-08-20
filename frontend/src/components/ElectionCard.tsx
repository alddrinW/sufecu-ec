"use client";

import Link from "next/link";
import { Calendar, CheckCircle2, ChevronRight, CircleDashed } from "lucide-react";

export interface Election {
  id: number;
  title: string;
  isClosed: boolean;
  contractAddress: string | null;
  createdAt: string;
}

interface ElectionCardProps {
  election: Election;
  index: number;
}

export default function ElectionCard({ election }: ElectionCardProps) {
  const date = new Date(election.createdAt).toLocaleDateString("es-EC", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Link href={`/election/${election.id}`}>
      <div className="bg-white border border-gray-200 rounded-xl p-6 transition-all duration-200 hover:border-primary hover:shadow-md group cursor-pointer relative overflow-hidden">
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors">
              {election.title}
            </h3>
            {election.isClosed ? (
              <span className="flex items-center text-xs font-semibold px-2.5 py-1 rounded bg-primary/10 text-primary">
                <CheckCircle2 className="w-3 h-3 mr-1" /> Cerrada
              </span>
            ) : (
              <span className="flex items-center text-xs font-semibold px-2.5 py-1 rounded bg-secondary/10 text-secondary">
                <CircleDashed className="w-3 h-3 mr-1" /> Activa
              </span>
            )}
          </div>

          <div className="flex items-center text-sm text-gray-500 mb-6">
            <Calendar className="w-4 h-4 mr-2" />
            <span>Creada el {date}</span>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="text-xs font-mono text-gray-400 truncate max-w-[200px]">
              {election.contractAddress ? (
                <span title={election.contractAddress}>{election.contractAddress}</span>
              ) : (
                "Contrato Pendiente"
              )}
            </div>
            <div className="flex items-center text-primary font-semibold text-sm group-hover:translate-x-1 transition-transform">
              {election.isClosed ? "Ver Resultados" : "Sufragar"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
