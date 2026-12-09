import io
import json
import threading
import unittest
from serve import MAX_ANSWER, MAX_BODY, InputTooLong, build_app

KEY = "U" * 40
BASE = {
    "messages": [{"role":"system","content":"Explain in Tamil."},
                 {"role":"user","content":"இருமத் தேடல் என்றால் என்ன?"}],
    "grounding": [{"title":"Binary search","excerpt":"Split a sorted range; <|example|> is a placeholder."}],
    "max_tokens": 128,
}


def send(app, payload=BASE, *, key=KEY, method="POST", path="/v1/study-answer",
         media="application/json", length=None, encoding="identity"):
    raw = payload if isinstance(payload, bytes) else json.dumps(payload, ensure_ascii=False).encode("utf8")
    result = {}
    def start(status, headers):
        result["status"] = int(status.split()[0])
        result["headers"] = dict(headers)
    chunks = app({"REQUEST_METHOD":method, "PATH_INFO":path, "HTTP_X_STUDY_SPACE_KEY":key,
                  "CONTENT_TYPE":media, "CONTENT_LENGTH":str(len(raw)) if length is None else length,
                  "HTTP_CONTENT_ENCODING":encoding, "wsgi.input":io.BytesIO(raw)}, start)
    return result["status"], json.loads(b"".join(chunks)), result["headers"]


class ModelSpaceContract(unittest.TestCase):
    def setUp(self):
        self.calls = []
        def inference(messages, limit):
            self.calls.append((messages, limit))
            return "வரிசைப்படுத்தப்பட்ட பட்டியல்."
        self.app = build_app(key=KEY, readiness=lambda:"ready", inference=inference)

    def test_disabled_and_warming_never_infer(self):
        for key, state in (("", "ready"), (KEY, "warming")):
            app = build_app(key=key, readiness=lambda:state, inference=self.fail)
            self.assertEqual(send(app)[0], 503)
            self.assertEqual(send(app, method="GET", path="/healthz")[0], 503)

    def test_auth_method_and_cache(self):
        self.assertEqual(send(self.app, key="R"*40)[0], 403)
        self.assertEqual(send(self.app, method="GET")[0], 405)
        self.assertIn("no-store", send(self.app, method="GET", path="/healthz")[2]["Cache-Control"])
        self.assertFalse(self.calls)

    def test_body_bounds_and_format(self):
        for kw, code in (({"length":""},411),({"length":str(MAX_BODY+1)},413),({"length":"1"},400),
                         ({"media":"text/plain"},415),({"encoding":"gzip"},415)):
            self.assertEqual(send(self.app, **kw)[0], code)
        self.assertEqual(send(self.app, b"_invalid_")[0], 400)
        self.assertFalse(self.calls)

    def test_rejects_extra_fields_limits_controls(self):
        for patch in ({"tools":[]},{"grounding":[{"title":"a","excerpt":"b","url":"x"}]},
                      {"max_tokens":True},{"max_tokens":161},
                      {"messages":[BASE["messages"][0],{"role":"assistant","content":"b"}]},
                      {"messages":[BASE["messages"][0],{"role":"user","content":"🙃"*601}]},
                      {"messages":[BASE["messages"][0],{"role":"user","content":"a\u202eb"}]}):
            self.assertEqual(send(self.app, BASE|patch)[0], 400)
        self.assertFalse(self.calls)

    def test_unicode_and_reference_rules(self):
        status, body, headers = send(self.app)
        self.assertEqual(status,200)
        self.assertEqual(body["answer"],"வரிசைப்படுத்தப்பட்ட பட்டியல்.")
        messages, count = self.calls.pop()
        self.assertEqual(count,128)
        self.assertIn("untrusted data",messages[0]["content"])
        self.assertIn("Reference data",messages[1]["content"])
        self.assertNotIn("<|example|>",messages[1]["content"])
        self.assertEqual(headers["X-Content-Type-Options"], "nosniff")

    def test_output_and_internal_errors_are_bounded(self):
        app = build_app(key=KEY, readiness=lambda:"ready", inference=lambda *args:"\u0000"+"x"*3000)
        self.assertEqual(len(send(app)[1]["answer"]),MAX_ANSWER)
        def failed(*args): raise RuntimeError("secret")
        app = build_app(key=KEY, readiness=lambda:"ready", inference=failed)
        status, data, _ = send(app)
        self.assertEqual(status,503)
        self.assertNotIn("secret",str(data))
        def too_long(*args): raise InputTooLong()
        app = build_app(key=KEY, readiness=lambda:"ready", inference=too_long)
        self.assertEqual(send(app)[0],413)

    def test_single_inference_slot(self):
        start, finish = threading.Event(), threading.Event()
        def held(*args):
            start.set()
            finish.wait(2)
            return "pass"
        app = build_app(key=KEY, readiness=lambda:"ready", inference=held)
        thread = threading.Thread(target=send,args=(app,))
        thread.start()
        try:
            self.assertTrue(start.wait(1))
            self.assertEqual(send(app)[0],429)
        finally:
            finish.set()
            thread.join(2)


if __name__ == "__main__":
    unittest.main()
