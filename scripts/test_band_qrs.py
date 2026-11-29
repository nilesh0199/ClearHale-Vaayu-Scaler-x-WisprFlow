import cv2
import os

det = cv2.QRCodeDetector()
d = 'D:/Scaler x Wispr Flow hackathon/public/brand'
files = [f for f in os.listdir(d) if f.startswith('qr-band-')]
files.sort()

all_pass = True
for f in files:
    path = os.path.join(d, f)
    img = cv2.imread(path)
    val, pts, _ = det.detectAndDecode(img)
    ok = (val == 'https://clearhale-vercel.vercel.app/')
    if not ok: all_pass = False
    print(f"[{'PASS' if ok else 'FAIL'}] {f} -> {val}")

print(f"Summary: {'ALL 6 BANDS PASS 100%' if all_pass else 'SOME FAILED'}")
