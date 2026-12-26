import unittest

from hanamikoji.codec import CodecError, decode_json, encode_json


class CodecTest(unittest.TestCase):
    def test_roundtrip_preserves_json(self):
        value = {"v": 1, "list": [1, 2, 3], "text": "żółta"}
        self.assertEqual(decode_json(encode_json(value)), value)

    def test_rejects_bad_tokens_and_oversized_data(self):
        with self.assertRaises(CodecError):
            decode_json("")
        with self.assertRaises(CodecError):
            decode_json("not-a-token")
        token = encode_json({"big": "x" * 2000})
        with self.assertRaises(CodecError):
            decode_json(token, max_json_bytes=1000)
