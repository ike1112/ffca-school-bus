"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in Leaflet + Next.js
// We move this to a useEffect to ensure it runs only on the client
function useLeafletFix() {
    useEffect(() => {
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
            iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
        });
    }, []);
}

// Component to update map view when bounds change
function MapUpdater({ bounds }) {
    const map = useMap();
    useEffect(() => {
        if (bounds) {
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [bounds, map]);
    return null;
}

export default function BusMap({ stops }) {
    useLeafletFix();
    const [bounds, setBounds] = useState(null);

    // Default center (Calgary)
    const defaultCenter = [51.0447, -114.0719];

    useEffect(() => {
        if (stops && stops.length > 0) {
            const latLngs = stops
                .filter(s => s.coordinates)
                .map(s => [s.coordinates.lat, s.coordinates.lng]);

            if (latLngs.length > 0) {
                setBounds(L.latLngBounds(latLngs));
            }
        }
    }, [stops]);

    // If no stops with coords, just show Calgary
    const stopsWithCoords = stops.filter(s => s.coordinates);

    return (
        <div className="h-full w-full rounded-lg overflow-hidden border border-gray-200 shadow-lg">
            <MapContainer
                center={defaultCenter}
                zoom={11}
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {stopsWithCoords.map((stop, idx) => (
                    <Marker
                        key={`${stop.time}-${idx}`}
                        position={[stop.coordinates.lat, stop.coordinates.lng]}
                    >
                        <Popup>
                            <div className="p-2">
                                <h3 className="font-bold text-sm text-blue-600">{stop.time}</h3>
                                <p className="text-xs mt-1 text-gray-700">{stop.location}</p>
                                {stop.is_school && <span className="mt-1 inline-block px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">School</span>}
                            </div>
                        </Popup>
                    </Marker>
                ))}

                {bounds && <MapUpdater bounds={bounds} />}
            </MapContainer>
        </div>
    );
}
