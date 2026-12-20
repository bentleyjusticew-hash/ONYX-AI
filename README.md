# ONYX AI — built from the model up

ONYX is an experimental language model project. It does not call OpenAI, Gemini, Ollama, or any hosted AI API, and it does not download pretrained model weights.

## What is implemented
- A custom byte-level UTF-8 tokenizer (256 token IDs).
- A decoder-only Transformer written in model.py, with causal self-attention, feed-forward blocks, embeddings, residual paths, and an output head.
- A next-token training loop, gradient clipping, and checkpoint saving.
- A local inference engine and chat server.
- Randomly initialized weights trained only from text you provide.

PyTorch is used as the tensor and automatic-differentiation engine. It is not supplying an AI model or pretrained weights.

## Run on Windows
1. Install Python 3.10 or newer.
2. In the repository folder, run:
   - py -m venv .venv
   - .venv\Scripts\activate
   - python -m pip install --upgrade pip
   - pip install -r requirements.txt
3. Add original, public-domain, or licensed plain-text files inside data/.
4. Train a first small model:
   - python train.py --steps 3000 --batch-size 4 --context 128 --width 128 --layers 4 --heads 4
5. Start the local chat:
   - python server.py
6. Open http://127.0.0.1:3000.

Weights are saved to checkpoints/onyx.pt. The server binds only to localhost.

## Hardware and expectations
CPU training works but may be slow. CUDA is used if PyTorch can access a compatible NVIDIA GPU. Older cards may not be supported by current PyTorch builds, so the GTX 960M may fall back to CPU. Start with the small configuration.

This is a real neural language model, but it is not ChatGPT-level. A randomly initialized model trained on a small amount of text will produce weak and repetitive output. Useful conversational ability requires a large clean dataset, many training steps, and substantially more compute. The repository contains the architecture and training system, not hidden pretrained weights.

## Privacy
Chat messages and training text stay on the local machine. The app does not send them to a remote AI provider. Browser conversation history is stored in local browser storage.
