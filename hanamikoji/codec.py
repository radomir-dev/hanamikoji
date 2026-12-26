"""Compressed URL-safe tokens for deep-linkable state."""
from __future__ import annotations

import base64
import gzip
import json
import zlib

MAX_TOKEN_BYTES = 192 * 1024
MAX_JSON_BYTES = 5 * 1024 * 1024


class CodecError(ValueError):
    pass


def encode_json(value: object) -> str:
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(raw, compresslevel=9, mtime=0)
    return base64.urlsafe_b64encode(compressed).decode("ascii").rstrip("=")


def decode_json(token: str, *, max_json_bytes: int = MAX_JSON_BYTES) -> object:
    if not isinstance(token, str) or not token:
        raise CodecError("empty state token")
    if len(token) > MAX_TOKEN_BYTES:
        raise CodecError("state token is too long")
    try:
        raw = base64.urlsafe_b64decode(token + "=" * (-len(token) % 4))
    except (ValueError, TypeError) as exc:
        raise CodecError("invalid state token") from exc
    try:
        decompressor = zlib.decompressobj(16 + zlib.MAX_WBITS)
        data = decompressor.decompress(raw, max_json_bytes + 1)
        if len(data) > max_json_bytes or decompressor.unconsumed_tail or not decompressor.eof:
            raise CodecError("state data is too large")
        data += decompressor.flush()
        if len(data) > max_json_bytes:
            raise CodecError("state data is too large")
        return json.loads(data.decode("utf-8"))
    except CodecError:
        raise
    except (zlib.error, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise CodecError("invalid state data") from exc
