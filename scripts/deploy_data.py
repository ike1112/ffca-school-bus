import json
import os
import re

def clean_address(raw_address):
    # Same logic as before to ensure cache key match
    cleaned = raw_address.replace("(CTS)", "").replace("(MAILBOXES)", "").replace("(FUTURE CTS)", "")
    cleaned = re.sub(r'^(SB|NB|EB|WB)\s+', '', cleaned)
    cleaned = re.sub(r'\s+(AFTER|BEFORE)\s+', ' & ', cleaned)
    cleaned = re.sub(r'\s+[SNWE]\s+ARM', '', cleaned)
    cleaned = " ".join(cleaned.split())
    if "Calgary" not in cleaned:
        # Match the format used in geocode_stops.py exactly for cache lookup
        cleaned += ", Calgary, AB"
    return cleaned

def deploy():
    raw_path = os.path.join("data", "raw_stops.json")
    cache_path = os.path.join("data", "geocode_cache.json")
    # Determine web data directory
    web_data_dir = os.path.join("web", "src", "data")
    dest_path = os.path.join(web_data_dir, "stops.json")
    
    if not os.path.exists(web_data_dir):
        os.makedirs(web_data_dir)
        
    with open(raw_path, 'r') as f:
        routes = json.load(f)
        
    if os.path.exists(cache_path):
        with open(cache_path, 'r') as f:
            cache = json.load(f)
    else:
        cache = {}
        
    merged_routes = []
    total_stops = 0
    stops_with_coords = 0
    
    for route in routes:
        new_route = {
            "route_name": route.get("route_name", "Unknown"),
            "file": route.get("file"),
            "stops": []
        }
        
        for stop in route["stops"]:
            if stop.get("is_school"):
                 query_address = "8710 ANCOURT RD SE, Calgary, AB"
            else:
                query_address = clean_address(stop["location"])
            
            coords = cache.get(query_address)
            
            new_stop = {
                "time": stop["time"],
                "location": stop["location"],
                "clean_address": query_address,
                "is_school": stop["is_school"],
                "coordinates": coords
            }
            new_route["stops"].append(new_stop)
            
            total_stops += 1
            if coords:
                stops_with_coords += 1
                
        merged_routes.append(new_route)
        
    with open(dest_path, 'w') as f:
        json.dump(merged_routes, f, indent=2)
        
    print(f"Deployed data to {dest_path}")
    print(f"Stats: {stops_with_coords}/{total_stops} stops have coordinates.")

if __name__ == "__main__":
    deploy()
