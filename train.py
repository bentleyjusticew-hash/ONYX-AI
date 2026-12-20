import argparse, glob, os
import torch
from model import OnyxTransformer
from tokenizer import ByteTokenizer

def main():
    p = argparse.ArgumentParser(description="Train ONYX from your own text; no pretrained weights.")
    p.add_argument("--steps", type=int, default=3000)
    p.add_argument("--batch-size", type=int, default=4)
    p.add_argument("--context", type=int, default=128)
    p.add_argument("--width", type=int, default=128)
    p.add_argument("--layers", type=int, default=4)
    p.add_argument("--heads", type=int, default=4)
    p.add_argument("--lr", type=float, default=3e-4)
    a = p.parse_args()
    paths = [x for x in glob.glob("data/**/*.txt", recursive=True) if not x.endswith("README.txt")]
    if not paths: raise SystemExit("Add permitted .txt training files inside data/ first.")
    corpus = "\n\n".join(open(x, encoding="utf-8", errors="replace").read() for x in paths)
    tokens = torch.tensor(ByteTokenizer().encode(corpus), dtype=torch.long)
    if len(tokens) < a.context + 2: raise SystemExit("Training text is too small; add more text.")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Training from random initialization on {device}; {len(tokens)} byte tokens.")
    model = OnyxTransformer(width=a.width, layers=a.layers, heads=a.heads, context=a.context).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=a.lr, weight_decay=0.1)
    model.train()
    for step in range(1, a.steps + 1):
        starts = torch.randint(0, len(tokens)-a.context-1, (a.batch_size,))
        x = torch.stack([tokens[s:s+a.context] for s in starts]).to(device)
        y = torch.stack([tokens[s+1:s+a.context+1] for s in starts]).to(device)
        _, loss = model(x, y)
        opt.zero_grad(set_to_none=True); loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step()
        if step == 1 or step % 100 == 0: print(f"step {step}/{a.steps} loss={loss.item():.4f}")
    os.makedirs("checkpoints", exist_ok=True)
    torch.save({"config": model.config, "model": model.state_dict(), "step": a.steps}, "checkpoints/onyx.pt")
    print("Saved checkpoints/onyx.pt")

if __name__ == "__main__": main()
