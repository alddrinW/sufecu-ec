"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import CandidateCard, { Candidate } from "@/components/CandidateCard";
import { Election } from "@/components/ElectionCard";
import { ArrowLeft, Loader2, ShieldCheck, Wallet, Mail, X } from "lucide-react";
import Link from "next/link";

export default function VotingPage() {
  const params = useParams();
  const router = useRouter();
  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [idNumber, setIdNumber] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [email, setEmail] = useState("");
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [electionRes, candidatesRes] = await Promise.all([
          api.get(`/election/${params.id}/status`),
          api.get("/public/candidates")
        ]);
        setElection(electionRes.data);
        setCandidates(candidatesRes.data);
      } catch (err) {
        setError("Error al cargar los datos de la elección.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [params.id]);

  const openEmailModal = () => {
    if (!selectedCandidate || !idNumber || !accessCode) {
      setError("Por favor, completa todos los campos y selecciona un candidato.");
      return;
    }
    setShowEmailModal(true);
  };

  const handleConfirmVote = async () => {
    if (!email || !email.includes('@')) {
      setError("Por favor, ingresa un correo electrónico válido.");
      return;
    }

    setVoting(true);
    setError("");

    try {
      await api.post(`/election/${params.id}/vote`, {
        candidateId: selectedCandidate,
        idNumber,
        accessCode,
        email
      });
      setShowEmailModal(false);
      setSuccess(true);
      setTimeout(() => {
        router.push(`/election/${params.id}/results`);
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || "Error al emitir el voto.");
      setVoting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!election) {
    return <div className="text-center mt-32 text-red-600 font-medium">Elección no encontrada</div>;
  }

  if (success) {
    return (
      <div className="bg-white flex flex-col items-center justify-center min-h-screen">
        <div
          className="w-24 h-24 bg-green-50 text-green-600 rounded-full flex items-center justify-center mb-6 border border-green-200"
        >
          <ShieldCheck className="w-12 h-12" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Voto Registrado con Éxito</h2>
        <p className="text-gray-600">Tu voto ha sido registrado de forma segura en la blockchain.</p>
        <p className="text-gray-400 mt-4 animate-pulse">Redirigiendo a los resultados...</p>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen text-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/" className="inline-flex items-center text-gray-500 hover:text-primary mb-8 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4 mr-2" /> Volver a Elecciones
        </Link>

        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-4 text-gray-900">{election.title}</h1>
          {election.isClosed ? (
            <div className="inline-block px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-medium">
              Esta elección está cerrada. Ya no es posible emitir votos.
            </div>
          ) : (
            <div className="inline-block px-4 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg flex items-center font-medium">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2" />
              Elección Activa
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-6 text-gray-900">Selecciona un Candidato</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {candidates.map((candidate, i) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  isSelected={selectedCandidate === candidate.id}
                  onSelect={setSelectedCandidate}
                  index={i}
                  disabled={election.isClosed}
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 p-6 rounded-2xl sticky top-28 shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center text-gray-900">
                <ShieldCheck className="w-5 h-5 mr-2 text-primary" /> Autenticación
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Número de Cédula</label>
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Ej: 1712345678"
                    disabled={election.isClosed || voting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Código PIN de Votación</label>
                  <input
                    type="password"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Tu PIN de 6 caracteres"
                    disabled={election.isClosed || voting}
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Ingresa el código PIN proporcionado por la autoridad electoral para autenticar tu voto de forma segura.
                  </p>
                </div>

                {error && (
                  <div className="text-red-600 text-sm p-3 bg-red-50 rounded-xl border border-red-200">
                    {error}
                  </div>
                )}

                <button
                  onClick={openEmailModal}
                  disabled={election.isClosed || voting || !selectedCandidate || !idNumber || !accessCode}
                  className="w-full mt-4 bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center shadow-sm"
                >
                  {voting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Emitir Voto"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Email Confirmation Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => !voting && setShowEmailModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                <Mail className="w-5 h-5 mr-2 text-primary" /> Certificado de Votación
              </h3>
              <button 
                onClick={() => setShowEmailModal(false)}
                disabled={voting}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4 text-sm">
                Ingresa tu correo electrónico para enviarte el certificado de votación con el comprobante criptográfico (Código QR).
              </p>
              <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50 mb-4"
                placeholder="tu.correo@ejemplo.com"
                disabled={voting}
              />
              
              {error && <div className="text-red-600 text-sm mb-4">{error}</div>}

              <button
                onClick={handleConfirmVote}
                disabled={voting || !email}
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center shadow-sm"
              >
                {voting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Confirmar y Emitir Voto Seguro"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
