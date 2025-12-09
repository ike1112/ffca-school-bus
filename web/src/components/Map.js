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

export default function BusMap({ stops, userLocation, closestStop }) {
    useLeafletFix();
    const [bounds, setBounds] = useState(null);
    const [redIcon, setRedIcon] = useState(null);

    // Default center (Calgary)
    const defaultCenter = [51.0447, -114.0719];

    // Create Red Icon on client side
    useEffect(() => {
        const icon = new L.Icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
        setRedIcon(icon);
    }, []);

    useEffect(() => {
        // If we found a closest stop, zoom to show just the User and that Stop
        if (userLocation && closestStop && closestStop.coordinates) {
            const p1 = [userLocation.lat, userLocation.lng];
            const p2 = [closestStop.coordinates.lat, closestStop.coordinates.lng];
            setBounds(L.latLngBounds([p1, p2]));
            return;
        }

        // Otherwise, standard fit bounds of all visible stops
        let points = [];
        if (stops && stops.length > 0) {
            const stopPoints = stops
                .filter(s => s.coordinates)
                .map(s => [s.coordinates.lat, s.coordinates.lng]);
            points = points.concat(stopPoints);
        }

        if (userLocation) {
            points.push([userLocation.lat, userLocation.lng]);
        }

        if (points.length > 0) {
            setBounds(L.latLngBounds(points));
        }
    }, [stops, userLocation, closestStop]);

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

                {stopsWithCoords.map((stop, idx) => {
                    // Check if this is the closest stop
                    const isClosest = closestStop &&
                        closestStop.coordinates &&
                        stop.coordinates.lat === closestStop.coordinates.lat &&
                        stop.coordinates.lng === closestStop.coordinates.lng;

                    return (
                        <Marker
                            key={`${stop.time}-${idx}-${isClosest ? 'closest' : 'normal'}`}
                            position={[stop.coordinates.lat, stop.coordinates.lng]}
                            icon={isClosest && redIcon ? redIcon : new L.Icon.Default()}
                        >
                            <Popup>
                                <div className="p-2">
                                    <h3 className={`font-bold text-sm ${isClosest ? 'text-red-600' : 'text-blue-600'}`}>
                                        {stop.time} {isClosest && '(CLOSEST)'}
                                    </h3>
                                    <p className="text-xs mt-1 text-gray-700">{stop.location}</p>
                                    {stop.distance !== undefined && (
                                        <p className="text-xs font-bold text-green-600 mt-1">{stop.distance.toFixed(2)} km away</p>
                                    )}
                                    {stop.is_school && <span className="mt-1 inline-block px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">School</span>}
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}

                {userLocation && (
                    <Marker position={[userLocation.lat, userLocation.lng]}>
                        <Popup>
                            <div className="font-bold text-sm">Your Location</div>
                        </Popup>
                    </Marker>
                )}

                {bounds && <MapUpdater bounds={bounds} />}
            </MapContainer>
        </div>
    );
}
