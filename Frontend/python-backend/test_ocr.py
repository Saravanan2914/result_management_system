import pytesseract
from PIL import Image

try:
    img = Image.open('test_result.png')
    text = pytesseract.image_to_string(img)
    print("OCR OUTPUT:")
    print(text)
except Exception as e:
    print(f"Error: {e}")
