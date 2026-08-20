"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import ElectionCard, { Election } from "@/components/ElectionCard";
import { Vote, BarChart3 } from "lucide-react";
import EcuadorMap from "@/components/EcuadorMap";

export default function Home() {
  const [elections, setElections] = useState<Election[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [provinceWinners, setProvinceWinners] = useState<Record<string, { partyName: string; candidateName: string; color: string }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [electionsRes, candidatesRes] = await Promise.all([
          api.get("/public/elections"),
          api.get("/public/candidates")
        ]);
        setElections(electionsRes.data);
        
        // Sort candidates by votes descending
        const sortedCandidates = candidatesRes.data.sort((a: any, b: any) => (b.votes || 0) - (a.votes || 0));
        setCandidates(sortedCandidates);

        if (electionsRes.data.length > 0) {
          const firstElectionId = electionsRes.data[0].id;
          try {
            const resultsRes = await api.get(`/public/election/${firstElectionId}/results`);
            const pResults = resultsRes.data.provinceResults;
            
            // Calculate winners per province
            const winners: Record<string, { partyName: string; candidateName: string; color: string }> = {};
            if (pResults) {
              for (const [prov, cands] of Object.entries(pResults)) {
                let winner = (cands as any[])[0];
                for (const c of (cands as any[])) {
                  if (c.votes > winner.votes) winner = c;
                }
                if (winner && winner.votes > 0) {
                  winners[prov] = {
                    partyName: winner.partyName,
                    candidateName: winner.candidateName,
                    color: winner.partyColor
                  };
                }
              }
            }
            setProvinceWinners(winners);
          } catch(e) {
            console.error("Could not fetch province results", e);
          }
        }
      } catch (err) {
        setError("Error al cargar los datos.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate total votes for percentages
  const totalVotes = candidates.reduce((sum, c) => sum + (c.votes || 0), 0);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Elections List */}
      <section id="elections" className="py-20 bg-gray-50 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Vote className="w-8 h-8 text-secondary" /> Procesos Electorales
            </h2>
            <p className="text-gray-500 mt-2">Selecciona un proceso para ejercer tu derecho al voto.</p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-6 h-48 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-8"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center p-12 bg-red-50 border border-red-200 rounded-xl text-red-600">
              <p>{error}</p>
            </div>
          ) : elections.length === 0 ? (
            <div className="text-center p-12 bg-white border border-gray-200 rounded-xl">
              <p className="text-gray-500 font-medium">No hay elecciones registradas en este momento.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {elections.map((election, index) => (
                <ElectionCard key={election.id} election={election} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Live Results Section */}
      {!loading && candidates.length > 0 && (
        <section className="py-20 bg-white border-t border-gray-100">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-bold text-gray-900 flex items-center justify-center gap-3">
                <BarChart3 className="w-8 h-8 text-primary" /> Resultados Electorales (En Vivo)
              </h2>
              <p className="text-gray-500 mt-2">Transmisión oficial de actas escrutadas.</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
              <div className="space-y-8">
                {candidates.map((candidate, index) => {
                  const votes = candidate.votes || 0;
                  const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(2) : "0.00";
                  
                  return (
                    <div key={candidate.id} className="relative">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold text-gray-300">#{index + 1}</span>
                            <span className="text-lg font-bold text-gray-900">{candidate.fullName}</span>
                          </div>
                          <span className="text-sm text-gray-500 ml-9">{candidate.party?.name} ({candidate.party?.acronym})</span>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900">{percentage}%</div>
                          <div className="text-sm text-gray-500">{votes} votos</div>
                        </div>
                      </div>
                      
                      <div className="w-full bg-gray-100 rounded-full h-3 ml-9 overflow-hidden">
                        <div 
                          className="bg-primary h-3 rounded-full transition-all duration-1000 ease-out"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="mt-10 pt-6 border-t border-gray-100 flex justify-between items-center text-sm text-gray-500">
                <span>Total de Votos Emitidos: <strong className="text-gray-900">{totalVotes}</strong></span>
                <span className="flex items-center"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></span> Sistema CNE Activo</span>
              </div>
            </div>

            {/* Map Section */}
            <div className="mt-12 text-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Mapa de Resultados Nacionales</h3>
              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 shadow-sm w-full mx-auto" style={{ maxWidth: '800px' }}>
                 <EcuadorMap provinceWinners={provinceWinners} />
              </div>
            </div>
            
          </div>
        </section>
      )}
    </div>
  );
}
