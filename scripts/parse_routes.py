import os
import re
import json
from pypdf import PdfReader

def parse_pdf(pdf_path):
    reader = PdfReader(pdf_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text() + "\n"
    
    lines = text.split('\n')
    route_data = {
        "file": os.path.basename(pdf_path),
        "stops": []
    }
    
    current_run_type = "AM" # Default assumption, can be refined
    
    # Regex for time at start of line: "07:16 AM ..."
    # Note: Sometimes there might be extra spaces or weird chars, so we try to be flexible
    line_pattern = re.compile(r'^(\d{2}:\d{2}\s?[AP]M)\s+(.+)$')
    
    for line in lines:
        line = line.strip()
        match = line_pattern.match(line)
        if match:
            time_str = match.group(1)
            location = match.group(2)
            
            # Identify Run Type change based on School Name presence or time jumps
            # For now, simplistic approach: verify if it's the school address
            is_school = "SOUTH MIDDLE SCHOOL" in location
            
            route_data["stops"].append({
                "time": time_str,
                "location": location,
                "is_school": is_school
            })
            
    return route_data

def main():
    base_dir = os.path.join("bus routes", "SMS")
    all_routes = []
    
    if not os.path.exists(base_dir):
        print(f"Directory not found: {base_dir}")
        return

    for filename in os.listdir(base_dir):
        if filename.endswith(".pdf"):
            full_path = os.path.join(base_dir, filename)
            print(f"Processing {filename}...")
            try:
                route_info = parse_pdf(full_path)
                # Try to extract a Route Name from filename (e.g., "R24")
                route_name = filename.split(" ")[0]
                route_info["route_name"] = route_name
                all_routes.append(route_info)
            except Exception as e:
                print(f"Failed to parse {filename}: {e}")
                
    # Save to JSON
    output_dir = "data"
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, "raw_stops.json")
    
    with open(output_path, 'w') as f:
        json.dump(all_routes, f, indent=2)
    
    print(f"Successfully extracted {len(all_routes)} routes to {output_path}")

if __name__ == "__main__":
    main()
