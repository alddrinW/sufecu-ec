"use client";

import React, { useMemo } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";

const geoUrl = "https://raw.githubusercontent.com/pabl-o-ce/Ecuador-geoJSON/master/provincias.geojson";

// Default gray if no color is provided
export function getPartyColor(partyName: string, dbColor?: string): string {
  if (dbColor) return dbColor;
  return "#E5E7EB"; 
}

// Map province names from the backend to match GeoJSON properties if needed
// GeoJSON typically uses DPA_DESPRO for province names
const normalizeProvinceName = (name: string) => {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
};

interface EcuadorMapProps {
  provinceWinners: Record<string, { partyName: string; candidateName: string; color: string }>;
}

export default function EcuadorMap({ provinceWinners }: EcuadorMapProps) {
  // Normalize the incoming province names for easy lookup
  const normalizedWinners = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [prov, data] of Object.entries(provinceWinners)) {
      map[normalizeProvinceName(prov)] = getPartyColor(data.partyName, data.color);
    }
    return map;
  }, [provinceWinners]);

  return (
    <div className="w-full h-full min-h-[500px] flex items-center justify-center bg-white rounded-xl border border-gray-100 overflow-hidden relative">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: 3000,
          center: [-79.5, -1.5]
        }}
        width={600}
        height={600}
        style={{ width: "100%", height: "auto" }}
      >
        <Geographies geography={geoUrl}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const provName = normalizeProvinceName(geo.properties.DPA_DESPRO || geo.properties.dpa_despro || geo.properties.name || "");
              const fillColor = normalizedWinners[provName] || "#f3f4f6"; // Light gray if no data
              
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={fillColor}
                  stroke="#ffffff"
                  strokeWidth={0.5}
                  style={{
                    default: { outline: "none" },
                    hover: { outline: "none", opacity: 0.8 },
                    pressed: { outline: "none" },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>
      
      {/* Legend overlay */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm p-4 rounded-lg shadow-sm border border-gray-200 text-sm">
        <h4 className="font-semibold text-gray-900 mb-2">Simbología</h4>
        {Object.entries(provinceWinners).length === 0 ? (
          <div className="text-gray-500 italic">No hay votos registrados</div>
        ) : (
          <div className="space-y-2">
            {Array.from(new Set(Object.values(provinceWinners).map(w => JSON.stringify({name: w.partyName, color: w.color})))).map(partyStr => {
              const party = JSON.parse(partyStr);
              return (
              <div key={party.name} className="flex items-center">
                <span 
                  className="w-4 h-4 rounded-full mr-2" 
                  style={{ backgroundColor: getPartyColor(party.name, party.color) }}
                ></span>
                <span className="text-gray-700">{party.name}</span>
              </div>
            )})}
          </div>
        )}
      </div>
    </div>
  );
}
