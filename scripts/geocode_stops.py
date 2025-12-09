import json
import os
import time
import re
import googlemaps
from geopy.geocoders import Nominatim

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
# Paste your API key here OR set it as an environment variable
# WARNING: Do not commit this file with the key if sharing code publicly.
GOOGLE_API_KEY = os.environ.get("GOOGLE_MAPS_API_KEY") 

def clean_address(raw_address):
    """
    Cleans raw bus stop text to be more geocoder-friendly.
    """
    # Remove common transit suffixes
    cleaned = raw_address.replace("(CTS)", "").replace("(MAILBOXES)", "").replace("(FUTURE CTS)", "")
    
    # Remove Directionals at start (SB, NB, EB, WB)
    cleaned = re.sub(r'^(SB|NB|EB|WB)\s+', '', cleaned)
    
    # Google Maps is smart, but "AFTER" / "BEFORE" can still be tricky.
    # Often replacing them with "and" or "&" works best for intersections.
    cleaned = re.sub(r'\s+(AFTER|BEFORE)\s+', ' & ', cleaned)
    
    # Remove extraneous text like "S ARM", "N ARM"
    cleaned = re.sub(r'\s+[SNWE]\s+ARM', '', cleaned)
    
    # Clean up multiple spaces
    cleaned = " ".join(cleaned.split())
    
    # Append City Context if missing
    if "Calgary" not in cleaned:
        cleaned += ", Calgary, AB"
        
    return cleaned

def get_google_coords(gmaps_client, address):
    try:
        # Google Maps Geocoding
        geocode_result = gmaps_client.geocode(address)
        
        if geocode_result:
            loc = geocode_result[0]['geometry']['location']
            return {"lat": loc['lat'], "lng": loc['lng']}
        return None
    except Exception as e:
        print(f"    [Google Error] {e}")
        return None

def get_nominatim_coords(geolocator, address):
    try:
        location = geolocator.geocode(address)
        if location:
            return {"lat": location.latitude, "lng": location.longitude}
        return None
    except Exception as e:
        print(f"    [Nominatim Error] {e}")
        return None

def main():
    if not GOOGLE_API_KEY:
        print("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!")
        print("WARNING: GOOGLE_MAPS_API_KEY is not set.")
        print("The script will fall back to Nominatim (very low accuracy for this data).")
        print("Please set the environment variable or edit the script to add your key.")
        print("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!")
        # Proceed anyway? Or stop? Let's proceed with fallback but user knows they asked for Google.
    
    # Setup Clients
    gmaps = googlemaps.Client(key=GOOGLE_API_KEY) if GOOGLE_API_KEY else None
    nominatim = Nominatim(user_agent="ffca_bus_project_v2")
    
    # Paths
    input_path = os.path.join("data", "raw_stops.json")
    output_path = os.path.join("data", "stops_final.json")
    cache_path = os.path.join("data", "geocode_cache.json")
    
    with open(input_path, 'r') as f:
        routes = json.load(f)
        
    # Load Cache
    cache = {}
    if os.path.exists(cache_path):
        with open(cache_path, 'r') as f:
            cache = json.load(f)
            
    total_stops = sum(len(r['stops']) for r in routes)
    print(f"Processing {total_stops} stops...")
    
    processed_count = 0
    found_count = 0
    
    for route in routes:
        print(f"--- Route {route.get('route_name', 'Unknown')} ---")
        for stop in route['stops']:
            raw_loc = stop['location']
            
            # School Override
            if stop.get('is_school'):
                query_address = "8710 ANCOURT RD SE, Calgary, AB"
                # Keep original behavior for cache consistency or update key format?
                # Let's clean it just to be safe so it looks like an address
            else:
                query_address = clean_address(raw_loc)
            
            stop['clean_address'] = query_address
            
            # Check Cache
            if query_address in cache and cache[query_address] is not None:
                # print(f"  [CACHE] {query_address}")
                stop['coordinates'] = cache[query_address]
                found_count += 1
            else:
                # Need to fetch
                print(f"  [FETCH] {query_address}")
                
                coords = None
                if gmaps:
                    coords = get_google_coords(gmaps, query_address)
                    if coords:
                        print(f"    -> [Google] Found: {coords}")
                    else:
                        print("    -> [Google] NOT FOUND")
                else:
                    # Fallback
                    coords = get_nominatim_coords(nominatim, query_address)
                    if coords:
                        print(f"    -> [OSM] Found: {coords}")
                        time.sleep(1.1) # Rate limit
                    else:
                        print("    -> [OSM] NOT FOUND")
                        time.sleep(1.1)
                
                # Update Cache (even if None, to avoid re-trying bad addresses repeatedly? 
                # Ideally yes, but for now we might want to retry if user fixes script)
                if coords:
                    cache[query_address] = coords
                    stop['coordinates'] = coords
                    found_count += 1
                else:
                    stop['coordinates'] = None
            
            processed_count += 1
            
            if processed_count % 10 == 0:
                with open(cache_path, 'w') as f:
                    json.dump(cache, f, indent=2)

    # Final Save
    with open(output_path, 'w') as f:
        json.dump(routes, f, indent=2)
    with open(cache_path, 'w') as f:
        json.dump(cache, f, indent=2)
        
    print(f"Done. Found coordinates for {found_count}/{total_stops} stops.")

if __name__ == "__main__":
    main()
