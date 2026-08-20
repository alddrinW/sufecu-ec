"use client";

import { useState } from "react";
import { CheckCircle2, User, FileText, X } from "lucide-react";
import Image from "next/image";

export interface Candidate {
  id: number;
  fullName: string;
  party: {
    name: string;
    logoUrl?: string;
    color?: string;
  };
  photoUrl?: string;
  planUrl?: string;
  workPlan?: string;
}

interface CandidateCardProps {
  candidate: Candidate;
  isSelected: boolean;
  onSelect: (id: number) => void;
  index: number;
  disabled?: boolean;
}

export default function CandidateCard({
  candidate,
  isSelected,
  onSelect,
  disabled = false,
}: CandidateCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const backendUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:4000';
  
  const getImageUrl = (url?: string) => {
    if (!url) return null;
    return url.startsWith('http') ? url : `${backendUrl}${url}`;
  };

  const photo = getImageUrl(candidate.photoUrl);
  const logo = getImageUrl(candidate.party.logoUrl);
  const partyColor = candidate.party.color || "#006533"; // Fallback to UIDE green

  return (
    <div
      onClick={() => !disabled && onSelect(candidate.id)}
      style={isSelected ? { borderColor: partyColor, boxShadow: `0 0 0 4px ${partyColor}20` } : {}}
      className={`relative rounded-xl cursor-pointer transition-all duration-200 overflow-hidden bg-white border ${
        isSelected
          ? "border-4" // Color and ring applied via inline style
          : disabled 
            ? "border-gray-200 opacity-50 cursor-not-allowed" 
            : "border-gray-200 hover:border-gray-400"
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Photo Section */}
        <div className="relative h-48 w-full bg-gray-100 flex items-center justify-center border-b border-gray-200">
          {photo ? (
            <Image
              src={photo}
              alt={candidate.fullName}
              fill
              className="object-cover"
            />
          ) : (
            <User className="w-16 h-16 text-gray-300" />
          )}
          
          {/* Party Logo Overlay */}
          {logo && (
            <div className="absolute top-3 right-3 w-10 h-10 rounded-full border border-gray-200 overflow-hidden bg-white shadow-sm">
              <Image src={logo} alt={candidate.party.name} fill className="object-cover" />
            </div>
          )}

          {/* Selected Overlay */}
          {isSelected && (
            <div className="absolute top-3 left-3 bg-white rounded-full shadow-md">
              <CheckCircle2 className="w-8 h-8" style={{ color: partyColor }} />
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="p-5 flex flex-col flex-grow">
          <h4 className="text-lg font-bold text-gray-900 mb-1">{candidate.fullName}</h4>
          <p className="text-sm font-semibold text-secondary mb-4">{candidate.party.name}</p>
          
          <div className="mt-auto pt-4 flex items-center justify-between">
            {candidate.workPlan || candidate.planUrl ? (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if (candidate.workPlan) {
                    setIsModalOpen(true);
                  } else if (candidate.planUrl) {
                    window.open(getImageUrl(candidate.planUrl) || '#', '_blank');
                  }
                }}
                className="flex items-center text-xs font-medium text-gray-500 hover:text-primary transition-colors"
              >
                <FileText className="w-4 h-4 mr-1" /> Ver Plan de Trabajo
              </button>
            ) : (
              <span className="text-xs text-gray-400">Sin plan de trabajo</span>
            )}
            
            {isSelected && (
              <span className="text-xs font-bold" style={{ color: partyColor }}>SELECCIONADO</span>
            )}
          </div>
        </div>
      </div>

      {/* Work Plan Modal */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => { e.stopPropagation(); setIsModalOpen(false); }}
        >
          <div 
            className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-2xl font-bold text-gray-900">Plan de Trabajo</h3>
              <button 
                onClick={(e) => { e.stopPropagation(); setIsModalOpen(false); }}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-grow text-gray-700 leading-relaxed text-lg whitespace-pre-wrap">
              {candidate.workPlan}
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button
                onClick={(e) => { e.stopPropagation(); setIsModalOpen(false); }}
                className="px-6 py-2 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
