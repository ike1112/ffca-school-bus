import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address');

    if (!address) {
        return NextResponse.json({ error: 'Address is required' }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'Server configuration error: Missing API Key' }, { status: 500 });
    }

    try {
        // Call Google Maps Geocoding API
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

        const res = await fetch(url);
        const data = await res.json();

        if (data.status === 'OK' && data.results.length > 0) {
            const location = data.results[0].geometry.location;
            const formattedAddress = data.results[0].formatted_address;
            return NextResponse.json({
                lat: location.lat,
                lng: location.lng,
                formattedAddress: formattedAddress
            });
        } else {
            console.error(`[API] Geocoding failed: ${JSON.stringify(data)}`);
            return NextResponse.json({ error: 'Address not found', details: data.status }, { status: 404 });
        }
    } catch (error) {
        console.error("[API] Server Error:", error);
        return NextResponse.json({ error: 'Failed to fetch coordinates' }, { status: 500 });
    }
}
