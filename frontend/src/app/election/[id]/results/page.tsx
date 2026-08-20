"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { ArrowLeft, Loader2, Trophy, BarChart3 } from "lucide-react";
import Link from "next/link";

interface Result {
  candidateId: number;
  candidateName: string;
  partyId: number;
  votes: number;
}

interface ElectionResults {
  electionId: number;
  title: string;
  isClosed: boolean;
  results: Result[];
}

export default function ResultsPage() {
  const params = useParams();
  const [data, setData] = useState<ElectionResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await api.get(`/public/election/${params.id}/results`);
        setData(response.data);
      } catch (err) {
        setError("Error al cargar los resultados. Es posible que aún no estén disponibles.");
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
    
    // Optional: Poll every 10 seconds for real-time updates
    const interval = setInterval(fetchResults, 10000);
    return () => clearInterval(interval);
  }, [params.id]);

  if (loading) {
    return (
      <div className="bg-white min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white min-h-screen flex flex-col items-center pt-32">
        <p className="text-red-600 font-medium mb-4">{error}</p>
        <Link href="/" className="text-primary font-bold hover:underline">Volver al Inicio</Link>
      </div>
    );
  }

  // Calculate total votes for percentage
  const totalVotes = data.results.reduce((acc, curr) => acc + curr.votes, 0);
  
  // Sort results descending
  const sortedResults = [...data.results].sort((a, b) => b.votes - a.votes);

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/" className="inline-flex items-center text-gray-500 hover:text-primary mb-8 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4 mr-2" /> Volver a Elecciones
        </Link>

        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-6 border border-gray-200">
            <BarChart3 className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold mb-2 text-gray-900">Resultados: {data.title}</h1>
          <p className="text-gray-600 text-lg">
            {data.isClosed ? "Resultados Finales (Elección Cerrada)" : "Resultados en Vivo (Elección Activa)"}
          </p>
          <div className="mt-4 text-sm font-bold text-primary bg-primary/10 inline-block px-4 py-2 rounded-full border border-primary/20">
            Total de Votos: {totalVotes}
          </div>
        </div>

        <div className="space-y-6">
          {sortedResults.map((result, index) => {
            const percentage = totalVotes > 0 ? ((result.votes / totalVotes) * 100).toFixed(1) : 0;
            const isWinner = data.isClosed && index === 0 && result.votes > 0;

            return (
              <div
                key={result.candidateId}
                className={`bg-white border border-gray-200 p-6 rounded-2xl relative overflow-hidden shadow-sm transition-all duration-300 ${isWinner ? 'border-2 border-secondary ring-4 ring-secondary/10' : ''}`}
              >
                {isWinner && (
                  <div className="absolute top-0 right-0 bg-secondary text-white text-xs font-bold px-3 py-1 rounded-bl-lg flex items-center shadow-sm">
                    <Trophy className="w-3 h-3 mr-1" /> GANADOR
                  </div>
                )}
                
                <div className="flex justify-between items-end mb-4 mt-2">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{result.candidateName}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-black text-primary">
                      {result.votes}
                    </div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">votos</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden relative border border-gray-200">
                  <div
                    className="h-full bg-primary relative transition-all duration-1000 ease-out"
                    style={{ width: `${percentage}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20" style={{ backgroundImage: 'linear-gradient(45deg,rgba(255,255,255,.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.15) 75%,transparent 75%,transparent)', backgroundSize: '1rem 1rem' }} />
                  </div>
                </div>
                <div className="text-right mt-2 text-sm font-bold text-gray-700">
                  {percentage}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
