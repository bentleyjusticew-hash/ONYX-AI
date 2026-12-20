class ByteTokenizer:
    """Deterministic UTF-8 byte tokenizer. Token IDs are 0 through 255."""
    vocab_size = 256
    def encode(self, text):
        return list(text.encode("utf-8", errors="replace"))
    def decode(self, token_ids):
        return bytes(int(i) for i in token_ids).decode("utf-8", errors="replace")
