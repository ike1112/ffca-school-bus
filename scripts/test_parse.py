from pypdf import PdfReader
import os

# Path to a sample PDF
pdf_path = os.path.join("bus routes", "SMS", "R24 SMS.pdf")

try:
    reader = PdfReader(pdf_path)
    print(f"Number of pages: {len(reader.pages)}")
    
    for i, page in enumerate(reader.pages):
        print(f"--- Page {i+1} ---")
        text = page.extract_text()
        print(text)
        print("----------------")
except Exception as e:
    print(f"Error: {e}")
