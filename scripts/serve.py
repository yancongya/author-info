#!/usr/bin/env python3
"""本地预览 / 编辑服务器：禁用缓存 + WebUI 保存接口。

- GET  任意静态文件：带 no-store，改完代码刷新即可看到最新版本
- POST /api/save     接收 {path, content}，只允许写 manifest.datasets 声明的 JSON
- POST /api/validate 运行 node scripts/validate-data.mjs，返回校验输出

用法（在仓库根目录）：
    python scripts/serve.py        # 默认 8099
    python scripts/serve.py 8100   # 指定端口

打开：
    http://127.0.0.1:8099/preview/index.html   只读预览
    http://127.0.0.1:8099/webui/index.html     数据编辑台
"""
import base64
import binascii
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "manifest.json"
DATA_ROOT = (ROOT / "data").resolve()
MAX_BODY = 2 * 1024 * 1024
MAX_UPLOAD_BODY = 12 * 1024 * 1024
MAX_IMAGE_BYTES = 6 * 1024 * 1024
LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}
IMAGE_MIME = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
IMAGE_FIELDS = {"avatar", "avatar_fallback", "qrcode", "wechat_qrcode"}


def exported_datasets():
    """manifest.datasets 声明的相对路径集合；保存接口只认这些文件。"""
    try:
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return set()
    paths = set()
    for desc in (manifest.get("datasets") or {}).values():
        rel = desc if isinstance(desc, str) else (desc or {}).get("path")
        if rel:
            paths.add(str(rel).replace("\\", "/"))
    return paths


def safe_target(rel):
    """把请求里的相对路径解析成 data/ 下的真实文件；不合法返回 None。"""
    rel = str(rel or "").replace("\\", "/").strip()
    if not rel.endswith(".json") or rel.startswith("/") or ".." in rel.split("/"):
        return None
    if rel not in exported_datasets():
        return None
    target = (ROOT / rel).resolve()
    try:
        target.relative_to(DATA_ROOT)
    except ValueError:
        return None
    return target


class StudioHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    # ---- 响应工具 ----

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_payload(self, limit=MAX_BODY):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > limit:
            raise ValueError("请求体为空或超过大小限制")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def local_request(self):
        """只接受本机页面发起的写请求；CLI 无 Origin 时放行。"""
        origin = self.headers.get("Origin")
        if not origin:
            return True
        parsed = urlparse(origin)
        return parsed.hostname in LOCAL_HOSTS

    # ---- API ----

    def do_POST(self):
        path = urlparse(self.path).path
        if path not in ("/api/save", "/api/validate", "/api/upload"):
            self.send_json(404, {"ok": False, "error": "unknown endpoint"})
            return
        if not self.local_request():
            self.send_json(403, {"ok": False, "error": "origin not allowed"})
            return
        try:
            payload = self.read_payload(MAX_UPLOAD_BODY if path == "/api/upload" else MAX_BODY)
        except (ValueError, json.JSONDecodeError) as err:
            self.send_json(400, {"ok": False, "error": f"请求无效：{err}"})
            return

        if path == "/api/save":
            self.save_dataset(payload)
        elif path == "/api/upload":
            self.upload_image(payload)
        else:
            self.run_validation()

    def save_dataset(self, payload):
        target = safe_target(payload.get("path"))
        if target is None:
            self.send_json(400, {"ok": False, "error": "只允许保存 manifest.datasets 声明的 data/*.json"})
            return

        content = payload.get("content")
        if not isinstance(content, str):
            self.send_json(400, {"ok": False, "error": "content 必须是 JSON 字符串"})
            return

        try:
            parsed = json.loads(content)
        except json.JSONDecodeError as err:
            self.send_json(400, {"ok": False, "error": f"JSON 无效：{err}"})
            return
        if not isinstance(parsed, dict):
            self.send_json(400, {"ok": False, "error": "JSON 顶层必须是对象"})
            return

        text = content.rstrip() + "\n"
        tmp_path = None
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp_path = tempfile.mkstemp(prefix=target.name + ".", suffix=".tmp", dir=str(target.parent))
            with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
                handle.write(text)
            os.replace(tmp_path, target)
            tmp_path = None
        except OSError as err:
            self.send_json(500, {"ok": False, "error": f"写入失败：{err}"})
            return
        finally:
            if tmp_path and os.path.exists(tmp_path):
                os.unlink(tmp_path)

        self.send_json(200, {"ok": True, "path": payload["path"], "bytes": len(text.encode("utf-8"))})

    def upload_image(self, payload):
        """把 dataURL 图片写进 data/resources/，只允许头像 / 二维码类字段。"""
        field = str(payload.get("path") or "").split(".")[-1]
        if field not in IMAGE_FIELDS:
            self.send_json(400, {"ok": False, "error": "只允许替换头像或二维码图片"})
            return

        data_url = str(payload.get("dataUrl") or "")
        match = re.match(r"^data:(image/[a-z0-9.+-]+);base64,(.+)$", data_url, re.I | re.S)
        if not match:
            self.send_json(400, {"ok": False, "error": "图片 dataURL 无效"})
            return
        ext = IMAGE_MIME.get(match.group(1).lower())
        if not ext:
            self.send_json(400, {"ok": False, "error": "只支持 PNG / JPEG / WebP / GIF"})
            return
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except (ValueError, binascii.Error):
            self.send_json(400, {"ok": False, "error": "图片 base64 无效"})
            return
        if not raw:
            self.send_json(400, {"ok": False, "error": "图片内容为空"})
            return
        if len(raw) > MAX_IMAGE_BYTES:
            self.send_json(413, {"ok": False, "error": "图片超过 6MB"})
            return

        resources = (DATA_ROOT / "resources").resolve()
        resources.mkdir(parents=True, exist_ok=True)
        base = re.sub(r"[^a-z0-9_-]+", "-", field.lower()).strip("-") or "image"
        stamp = time.strftime("%Y%m%d-%H%M%S")
        name = f"{base}-{stamp}{ext}"
        target = resources / name
        index = 1
        while target.exists():
            name = f"{base}-{stamp}-{index}{ext}"
            target = resources / name
            index += 1

        tmp_path = None
        try:
            fd, tmp_path = tempfile.mkstemp(prefix=target.name + ".", suffix=".tmp", dir=str(resources))
            with os.fdopen(fd, "wb") as handle:
                handle.write(raw)
            os.replace(tmp_path, target)
            tmp_path = None
        except OSError as err:
            self.send_json(500, {"ok": False, "error": f"图片写入失败：{err}"})
            return
        finally:
            if tmp_path and os.path.exists(tmp_path):
                os.unlink(tmp_path)

        rel = target.relative_to(ROOT).as_posix()
        self.send_json(200, {"ok": True, "path": rel, "bytes": len(raw)})

    def run_validation(self):
        node = shutil.which("node")
        if not node:
            self.send_json(500, {"ok": False, "error": "找不到 node，无法运行校验"})
            return
        try:
            proc = subprocess.run(
                [node, "scripts/validate-data.mjs"],
                cwd=str(ROOT),
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=30,
            )
        except subprocess.TimeoutExpired:
            self.send_json(500, {"ok": False, "error": "校验超时（30s）"})
            return

        self.send_json(
            200,
            {
                "ok": proc.returncode == 0,
                "code": proc.returncode,
                "stdout": proc.stdout,
                "stderr": proc.stderr,
            },
        )


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8099
    handler = partial(StudioHandler, directory=str(ROOT))
    print(f"serving on http://127.0.0.1:{port}/webui/index.html  (no-store)")
    print(f"preview:  http://127.0.0.1:{port}/preview/index.html")
    print("stop with Ctrl+C")
    ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
