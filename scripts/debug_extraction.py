import os
import re
from pypdf import PdfReader

def debug_pdf_extraction():
    base_dir = os.path.join("bus routes", "SMS")
    
    # Same regex as before
    line_pattern = re.compile(r'^(\d{2}:\d{2}\s?[AP]M)\s+(.+)$')
    
    for filename in os.listdir(base_dir):
        if not filename.endswith(".pdf"):
            continue
            
        path = os.path.join(base_dir, filename)
        reader = PdfReader(path)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
            
        print(f"--- {filename} ---")
        lines = text.split('\n')
        for line in lines:
            line = line.strip()
            if not line: continue
            
            # Skip obvious headers/footers
            if "Run Report" in line or "Access MyBusStop" in line or "Run ID:" in line:
                continue
            if "Students are expected" in line or "Parent or guardian" in line or "permission form" in line:
                continue
            
            # Check if it matches our pattern
            if not line_pattern.match(line):
                # Print suspicious lines that look like stops but failed regex
                # e.g. contains "AM" or "PM" but didn't match start
                if "AM" in line or "PM" in line:
                    print(f"SKIPPED: {line}")

if __name__ == "__main__":
    debug_pdf_extraction()
