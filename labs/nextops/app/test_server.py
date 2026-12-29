import unittest
from server import route


class Contract(unittest.TestCase):
    def test_request(self):
        self.assertEqual(route("/api", lambda: {"rpm": 1800}), (200, {"rpm": 1800}))

    def test_probe(self):
        self.assertEqual(route("/health", None)[0], 200)

    def test_missing(self):
        self.assertEqual(route("/metrics")[0], 404)

    def test_failure(self):
        def fail():
            raise ConnectionError("private diagnostic")
        self.assertEqual(route("/api", fail), (503, {"error": "reading unavailable"}))
