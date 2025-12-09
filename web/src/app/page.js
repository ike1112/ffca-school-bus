"use client";

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import rawRoutes from '@/data/stops.json';

// Dynamic import with NO SSR to avoid window not found errors
const BusMap = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center bg-slate-200 text-gray-500">Loading Map...</div>
});

export default function Home() {
  const [selectedRouteName, setSelectedRouteName] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Extract unique route names
  const routeNames = useMemo(() => {
    const names = rawRoutes.map(r => r.route_name);
    return ['All', ...new Set(names)].sort();
  }, []);

  // Filter logic
  const filteredStops = useMemo(() => {
    let stops = [];

    // First flatten suitable routes
    rawRoutes.forEach(route => {
      if (selectedRouteName === 'All' || route.route_name === selectedRouteName) {
        // Add route name to stop for display
        const routeStops = route.stops.map(s => ({ ...s, route_name: route.route_name }));
        stops = stops.concat(routeStops);
      }
    });

    // Then filter by search term
    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      stops = stops.filter(s =>
        s.location.toLowerCase().includes(lowerTerm) ||
        s.clean_address.toLowerCase().includes(lowerTerm)
      );
    }

    return stops;
  }, [selectedRouteName, searchTerm]);

  return (
    <main className="flex h-screen w-full flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-white shadow-xl z-20 flex flex-col h-[40vh] md:h-full">
        <div className="p-6 bg-blue-900 text-white">
          <h1 className="text-2xl font-bold tracking-tight">FFCA Bus Connect</h1>
          <p className="text-blue-200 text-sm mt-1">South Middle School</p>
        </div>

        <div className="p-4 border-b border-gray-100 space-y-4">
          {/* Search */}
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-400 mb-1">Search Stop</label>
            <input
              type="text"
              placeholder="e.g. Somerset, 24 St..."
              className="w-full p-2 rounded-md border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Route Filter */}
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-400 mb-1">Select Route</label>
            <select
              className="w-full p-2 rounded-md border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
              value={selectedRouteName}
              onChange={(e) => setSelectedRouteName(e.target.value)}
            >
              {routeNames.map(name => (
                <option key={name} value={name}>{name === 'All' ? 'Show All Routes' : `Route ${name}`}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          <div className="text-xs text-center text-gray-400 py-2">
            Showing {filteredStops.length} stops
          </div>

          {filteredStops.map((stop, idx) => (
            <div
              key={`${stop.route_name}-${idx}`}
              className={`p-3 rounded-lg border text-left transition ${stop.coordinates ? 'bg-white border-gray-100 hover:border-blue-300 hover:shadow-sm cursor-pointer' : 'bg-gray-50 border-transparent opacity-60'
                }`}
            >
              <div className="flex justify-between items-start">
                <span className="font-bold text-blue-700 text-sm">{stop.time}</span>
                <span className="text-[10px] uppercase font-bold text-gray-400 bg-gray-100 px-1.5 rounded">{stop.route_name}</span>
              </div>
              <div className="text-xs text-gray-600 mt-1 line-clamp-2" title={stop.location}>
                {stop.location}
              </div>
              {!stop.coordinates && (
                <div className="text-[10px] text-red-400 mt-1 italic">
                  Location pending geocode
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative h-[60vh] md:h-full bg-slate-200">
        <BusMap stops={filteredStops} />
      </div>
    </main>
  );
}
