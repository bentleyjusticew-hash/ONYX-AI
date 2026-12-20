import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
import torch
from model import OnyxTransformer
from tokenizer import ByteTokenizer

ROOT = Path(__file__).resolve().parent
WEIGHTS = ROOT / "checkpoints" / "onyx.pt"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
tokenizer = ByteTokenizer()
model = None

def load_model():
    global model
    if not WEIGHTS.exists(): return
    try:
        saved = torch.load(WEIGHTS, map_location=DEVICE, weights_only=True)
        candidate = OnyxTransformer(**saved["config"]).to(DEVICE)
        candidate.load_state_dict(saved["model"]); candidate.eval(); model = candidate
        print(f"Loaded ONYX weights on {DEVICE}, training step {saved.get('step', '?')}")
    except Exception as exc: print("Checkpoint load failed:", exc)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "public"), **kwargs)
    def send_json(self, status, data):
        raw = json.dumps(data).encode()
        self.send_response(status); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_GET(self):
        if urlparse(self.path).path == "/api/health":
            self.send_json(200, {"ok": True, "trained": model is not None, "device": DEVICE})
        else: super().do_GET()
    def do_POST(self):
        if urlparse(self.path).path != "/api/chat":
            self.send_json(404, {"error": "Not found"}); return
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n > 16000: self.send_json(413, {"error": "Message too long."}); return
            message = str(json.loads(self.rfile.read(n) or b"{}").get("message", "")).strip()
            if not message: self.send_json(400, {"error": "Write a message first."}); return
            if model is None:
                self.send_json(503, {"error": "The ONYX neural network is coded but untrained. Add text to data/ and run python train.py."}); return
            prompt = tokenizer.encode("User: " + message + "\nONYX:")
            ids = torch.tensor([prompt], dtype=torch.long, device=DEVICE)
            with torch.no_grad(): generated = model.generate(ids, max_new_tokens=160)[0].tolist()
            self.send_json(200, {"reply": tokenizer.decode(generated[len(prompt):]).strip()})
        except Exception as exc: self.send_json(500, {"error": "Local inference error: " + str(exc)})
    def log_message(self, fmt, *args): print(fmt % args)

if __name__ == "__main__":
    load_model()
    print("ONYX local chat: http://127.0.0.1:3000")
    ThreadingHTTPServer(("127.0.0.1", 3000), Handler).serve_forever()
