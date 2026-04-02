from PIL import Image, ImageDraw, ImageFont

img = Image.new('RGB', (800, 300), color = (255, 255, 255))
d = ImageDraw.Draw(img)
d.text((10,10), "Semester: 05", fill=(0,0,0))
d.text((10,50), "231ITV11   Data Structures   A+   PASS", fill=(0,0,0))
d.text((10,90), "231ITV12   Algorithms        B    PASS", fill=(0,0,0))

img.save('test_result.png')
