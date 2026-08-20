"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { PlusCircle, Upload, ShieldAlert, Loader2, Users, FileSpreadsheet } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminPage() {
  const [parties, setParties] = useState<any[]>([]);
  const [elections, setElections] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [partiesRes, electionsRes] = await Promise.all([
        api.get("/public/parties"),
        api.get("/public/elections")
      ]);
      setParties(partiesRes.data);
      setElections(electionsRes.data);
    } catch (error) {
      console.error(error);
    }
  };

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 5000);
  };

  const handleCreateParty = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/admin/party`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al crear partido");
      
      showMessage("Partido creado exitosamente!", "success");
      form.reset();
      fetchData();
    } catch (error: any) {
      showMessage(error.message || "Error al crear partido", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCandidate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/admin/candidate`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al crear candidato");

      showMessage("Candidato creado exitosamente!", "success");
      form.reset();
    } catch (error: any) {
      showMessage(error.message || "Error al crear candidato", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateElection = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      title: (form.elements.namedItem("title") as HTMLInputElement).value,
      startTime: (form.elements.namedItem("startTime") as HTMLInputElement).value,
      endTime: (form.elements.namedItem("endTime") as HTMLInputElement).value,
    };
    try {
      await api.post("/admin/election", data);
      showMessage("Elección creada exitosamente!", "success");
      form.reset();
      fetchData();
    } catch (error: any) {
      showMessage(error.response?.data?.error || "Error al crear elección", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadVoterRoll = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const electionId = formData.get("electionId");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/admin/election/${electionId}/voter-roll`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al subir el padrón electoral");

      showMessage("Padrón electoral subido y Árbol de Merkle generado!", "success");
      form.reset();
    } catch (error: any) {
      showMessage(error.message || "Error al subir el padrón electoral", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/admin/bulk`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Error al realizar la carga masiva");

      const res = data.results;
      showMessage(`Carga Masiva exitosa! Partidos: ${res.partiesCreated}, Candidatos: ${res.candidatesCreated}, Elecciones: ${res.electionsCreated}`, "success");
      form.reset();
      fetchData();
    } catch (error: any) {
      showMessage(error.message || "Error al realizar la carga masiva", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12 border-b border-gray-200 pb-6 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold flex items-center text-gray-900">
            <ShieldAlert className="w-8 h-8 mr-3 text-primary" /> Panel de Administración
          </h1>
          <p className="text-gray-500 mt-2">Gestiona elecciones, candidatos y votantes.</p>
        </div>
        <div>
          <a href="/admin/audit" className="inline-flex items-center px-6 py-3 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-colors shadow-sm">
            <ShieldAlert className="w-5 h-5 mr-2" />
            Auditoría CNE (En Vivo)
          </a>
        </div>
      </div>

      {message.text && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 mb-8 rounded-xl border ${
            message.type === "error" ? "bg-red-50 border-red-200 text-red-600" : "bg-green-50 border-green-200 text-green-600"
          }`}
        >
          {message.text}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Create Party */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold mb-6 flex items-center text-gray-900">
            <Users className="w-5 h-5 mr-2 text-primary" /> Crear Partido Político
          </h2>
          <form onSubmit={handleCreateParty} className="space-y-4">
            <input name="name" required placeholder="Nombre del Partido" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input name="acronym" required placeholder="Siglas" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input name="representative" placeholder="Nombre del Representante" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Logo del Partido</label>
              <input type="file" name="logo" accept="image/*" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><PlusCircle className="w-4 h-4 mr-2" /> Añadir Partido</>}
            </button>
          </form>
        </div>

        {/* Create Candidate */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold mb-6 flex items-center text-gray-900">
            <Users className="w-5 h-5 mr-2 text-secondary" /> Crear Candidato
          </h2>
          <form onSubmit={handleCreateCandidate} className="space-y-4">
            <input name="fullName" required placeholder="Nombre Completo" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-secondary/50" />
            <input name="idHash" required placeholder="Cédula de Identidad (Hash)" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-secondary/50" />
            <select name="partyId" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 appearance-none focus:outline-none focus:ring-2 focus:ring-secondary/50">
              <option value="">Seleccionar Partido...</option>
              {parties.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600 mb-1 block">Foto</label>
                <input type="file" name="photo" accept="image/*" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-2 py-2 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:bg-secondary/10 file:text-secondary hover:file:bg-secondary/20" />
              </div>
              <div>
                <label className="text-sm text-gray-600 mb-1 block">Plan (PDF)</label>
                <input type="file" name="plan" accept=".pdf" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-2 py-2 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:bg-secondary/10 file:text-secondary hover:file:bg-secondary/20" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-secondary hover:bg-secondary/90 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><PlusCircle className="w-4 h-4 mr-2" /> Añadir Candidato</>}
            </button>
          </form>
        </div>

        {/* Create Election */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold mb-6 flex items-center text-gray-900">
            <FileSpreadsheet className="w-5 h-5 mr-2 text-accent" /> Crear Elección
          </h2>
          <form onSubmit={handleCreateElection} className="space-y-4">
            <input name="title" required placeholder="Título de la Elección" className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent/50" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600 mb-1 block">Fecha de Inicio</label>
                <input type="datetime-local" name="startTime" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent/50" />
              </div>
              <div>
                <label className="text-sm text-gray-600 mb-1 block">Fecha de Fin</label>
                <input type="datetime-local" name="endTime" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent/50" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-accent hover:bg-accent/90 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><PlusCircle className="w-4 h-4 mr-2" /> Crear Elección</>}
            </button>
          </form>
        </div>

        {/* Upload Voter Roll */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold mb-6 flex items-center text-gray-900">
            <Upload className="w-5 h-5 mr-2 text-gray-700" /> Subir Padrón Electoral
          </h2>
          <form onSubmit={handleUploadVoterRoll} className="space-y-4">
            <select name="electionId" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 appearance-none focus:outline-none focus:ring-2 focus:ring-gray-400">
              <option value="">Seleccionar Elección...</option>
              {elections.map(e => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Padrón Electoral (CSV)</label>
              <input type="file" name="csv" accept=".csv" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200" />
            </div>
            <p className="text-xs text-gray-500">El CSV debe contener únicamente la columna `idNumber` (Cédula). El sistema generará automáticamente las billeteras custodiadas y los códigos PIN para cada votante.</p>
            <button type="submit" disabled={loading} className="w-full bg-gray-800 hover:bg-gray-900 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Upload className="w-4 h-4 mr-2" /> Subir y Generar Árbol</>}
            </button>
          </form>
        </div>

        {/* Bulk JSON Upload */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-6 flex items-center text-gray-900">
            <FileSpreadsheet className="w-5 h-5 mr-2 text-indigo-600" /> Carga Masiva (JSON)
          </h2>
          <form onSubmit={handleBulkUpload} className="space-y-4">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Archivo JSON (Partidos, Candidatos, Elecciones)</label>
              <input type="file" name="json" accept=".json" required className="w-full bg-white border border-gray-300 text-gray-900 rounded-xl px-4 py-3 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100" />
            </div>
            <p className="text-xs text-gray-500">Sube un archivo .json estructurado para crear la elección, los partidos y sus candidatos. Nota: El padrón electoral se sube aparte usando la herramienta de arriba.</p>
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center shadow-sm">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Upload className="w-4 h-4 mr-2" /> Ejecutar Carga Masiva</>}
            </button>
          </form>
        </div>

      </div>
    </div>
    </div>
  );
}
