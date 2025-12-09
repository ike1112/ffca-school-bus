"use client";

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import rawRoutes from '@/data/stops.json';
import { getDistance } from '@/utils/distance';

// Dynamic import with NO SSR to avoid window not found errors
const BusMap = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center bg-slate-200 text-gray-500">Loading Map...</div>
});

export default function Home() {
  const [selectedRouteName, setSelectedRouteName] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // New State for Address Search
  const [addressQuery, setAddressQuery] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [isSearchingAddr, setIsSearchingAddr] = useState(false);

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

    // If User Location exists, calculate distances and sort
    if (userLocation) {
      stops = stops.map(stop => {
        if (stop.coordinates) {
          const dist = getDistance(
            userLocation.lat, userLocation.lng,
            stop.coordinates.lat, stop.coordinates.lng
          );
          return { ...stop, distance: dist };
        }
        return { ...stop, distance: Infinity };
      });

      // Sort by distance
      stops.sort((a, b) => a.distance - b.distance);
    }

    // Then filter by search term
    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      stops = stops.filter(s =>
        s.location.toLowerCase().includes(lowerTerm) ||
        s.clean_address.toLowerCase().includes(lowerTerm)
      );
    }

    return stops;
  }, [selectedRouteName, searchTerm, userLocation]);

  // Handler for finding address
  const handleFindAddress = async (e) => {
    e.preventDefault();
    if (!addressQuery) return;

    setIsSearchingAddr(true);

    try {
      // Call our internal API (which uses Google Maps)
      const q = encodeURIComponent(addressQuery + ", Calgary, Alberta");
      const res = await fetch(`/api/geocode?address=${q}`);
      const data = await res.json();

      if (res.ok && data.lat) {
        setUserLocation({ lat: data.lat, lng: data.lng });
        setSelectedRouteName('All');
        setSearchTerm('');
        // data.formattedAddress could be used to show "Found: 123 Street"
      } else {
        alert("Address not found. Please check spelling.");
      }
    } catch (err) {
      console.error(err);
      alert("Error finding location");
    } finally {
      setIsSearchingAddr(false);
    }
  };

  const handleClearLocation = () => {
    setUserLocation(null);
    setAddressQuery('');
  };

  return (
    <main className="flex h-screen w-full flex-col md:flex-row bg-slate-50 text-slate-900" suppressHydrationWarning>
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-white shadow-xl z-20 flex flex-col h-[40vh] md:h-full">
        <div className="p-6 bg-blue-900 text-white">
          <h1 className="text-2xl font-bold tracking-tight">FFCA Bus Connect</h1>
          <p className="text-blue-200 text-sm mt-1">South Middle School</p>
        </div>

        <div className="p-4 border-b border-gray-100 space-y-4">
          {/* Find Closest Stop Section */}
          <div className="bg-blue-50 p-3 rounded-md border border-blue-100">
            <label className="block text-xs font-bold uppercase text-blue-800 mb-1">Find Closest Stop</label>
            <form onSubmit={handleFindAddress} className="flex gap-1">
              <input
                type="text"
                placeholder="Enter home address..."
                className="flex-1 p-2 rounded border border-blue-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                value={addressQuery}
                onChange={(e) => setAddressQuery(e.target.value)}
              />
              <button
                type="submit"
                disabled={isSearchingAddr}
                className="bg-blue-600 text-white px-3 rounded text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {isSearchingAddr ? '...' : 'Go'}
              </button>
            </form>
            {userLocation && (
              <div className="mt-2 flex justify-between items-center text-xs text-green-700 bg-green-50 px-2 py-1 rounded">
                <span>📍 Location Set</span>
                <button onClick={handleClearLocation} className="underline text-red-500 hover:text-red-700">Clear</button>
              </div>
            )}
          </div>

          <hr className="border-gray-100" />

          {/* Search */}
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-400 mb-1">Filter Stops</label>
            <input
              type="text"
              placeholder="e.g. 24 St..."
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

              {/* Distance Badge */}
              {stop.distance !== undefined && (
                <div className="mt-1">
                  <span className="inline-block bg-green-100 text-green-800 text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {stop.distance.toFixed(2)} km away
                  </span>
                </div>
              )}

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
        <BusMap
          stops={filteredStops}
          userLocation={userLocation}
          // Pass the first stop as 'closest' only if we have a user location and sorted results
          closestStop={userLocation && filteredStops.length > 0 ? filteredStops[0] : null}
        />
      </div>
    </main>
  );
}
