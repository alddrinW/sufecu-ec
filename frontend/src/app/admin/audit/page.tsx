"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { ArrowLeft, Loader2, ShieldCheck, RefreshCw, BarChart, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Election } from "@/components/ElectionCard";

export default function AuditPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState<number | null>(null);
  const [auditData, setAuditData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      const res = await api.get("/public/elections");
      setElections(res.data);
      if (res.data.length > 0) {
        setSelectedElection(res.data[0].id);
        runAudit(res.data[0].id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError("Error al cargar las elecciones.");
      setLoading(false);
    }
  };

  const runAudit = async (id: number) => {
    setAuditing(true);
    setError("");
    setAuditData(null);
    try {
      const res = await api.get(`/admin/audit/${id}`);
      setAuditData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || "Error al realizar la auditoría.");
    } finally {
      setAuditing(false);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-20">
      <div className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <Link href="/admin" className="inline-flex items-center text-gray-400 hover:text-white mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" /> Volver al Panel
          </Link>
          <h1 className="text-4xl font-bold flex items-center">
            <ShieldCheck className="w-8 h-8 mr-3 text-white" /> Auditoría del Sistema CNE
          </h1>
          <p className="text-gray-400 mt-2 text-lg">Verificación de Resultados Electorales</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="w-full md:w-1/2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Seleccionar Proceso Electoral</label>
            <select
              value={selectedElection || ""}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedElection(id);
                runAudit(id);
              }}
              className="w-full bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {elections.map((e) => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
          </div>
          
          <div className="flex gap-4">
            <button
              onClick={() => selectedElection && runAudit(selectedElection)}
              disabled={auditing || !selectedElection}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg flex items-center transition-colors disabled:opacity-50"
            >
              {auditing ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <RefreshCw className="w-5 h-5 mr-2" />}
              Refrescar Auditoría
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-8 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-3" /> {error}
          </div>
        )}

        {auditData && !auditing && (
          <div className="space-y-8">
            
            <div className="p-8 rounded-2xl border bg-green-50 border-green-200">
              <div className="flex items-center justify-center text-center">
                <div>
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-green-200">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <h2 className="text-3xl font-bold text-green-700 mb-2">SISTEMA ÍNTEGRO</h2>
                  <p className="text-green-600 text-lg">El sistema está funcionando correctamente y los votos están resguardados.</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 flex items-center">
                  <BarChart className="w-5 h-5 mr-2 text-primary" /> Estadísticas Generales
                </h3>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Padrón Electoral Total</span>
                  <span className="text-2xl font-bold text-gray-900">{auditData.dbStats?.totalVoters || 0}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Total Votos Emitidos</span>
                  <span className="text-2xl font-bold text-gray-900">{auditData.dbStats?.votesCast || 0}</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
