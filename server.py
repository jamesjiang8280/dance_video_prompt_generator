#!/usr/bin/env python3
"""H3 热舞分镜工坊 · 本地服务（静态文件 + 项目配置 API）。

仅监听 127.0.0.1。项目配置保存在项目根目录下的 Proj/ 文件夹中，
每个项目一个子文件夹，里面至少有一个 *-config.md 配置文件。

API:
  GET  /api/projects        列出所有项目文件夹
  POST /api/projects/create {name, content}  新建项目并写入初始配置
  POST /api/projects/open   {folder}         读取项目配置 Markdown
  POST /api/projects/save   {folder, content} 保存当前全量配置
  POST /api/projects/delete {folder}         删除项目文件夹
"""

import json
import re
import shutil
import sys
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECTS_DIR = ROOT / "Proj"
if not PROJECTS_DIR.exists():
    PROJECTS_DIR.mkdir()

SAFE_NAME_RE = re.compile(r"^[A-Za-z0-9\u4e00-\u9fff_\- ]{1,60}$")
WINDOWS_RESERVED = {
    "CON", "PRN", "AUX", "NUL",
    *(f"COM{i}" for i in range(1, 10)),
    *(f"LPT{i}" for i in range(1, 10)),
}


def now_stamp():
    return datetime.now().strftime("%Y%m%d_%H%M%S")


def readable_time(timestamp):
    return datetime.fromtimestamp(timestamp).strftime("%Y-%m-%d %H:%M:%S")


def clean_name(raw):
    name = str(raw or "").strip()
    if not name:
        raise ValueError("项目名称不能为空")
    if len(name) > 60:
        raise ValueError("项目名称不能超过 60 个字符")
    if not SAFE_NAME_RE.match(name):
        raise ValueError("项目名称只能使用中英文、数字、空格、下划线和连字符")
    if name.startswith(".") or name.upper() in WINDOWS_RESERVED:
        raise ValueError("项目名称不合法")
    return name


def project_path(folder):
    name = str(folder or "").strip()
    if not name or not SAFE_NAME_RE.match(name) or name.startswith("."):
        raise ValueError("项目文件夹不合法")
    path = PROJECTS_DIR / name
    if path.is_symlink() or not path.is_dir():
        raise ValueError("项目不存在")
    return path


def config_files(folder):
    return sorted(
        (item for item in folder.glob("*-config.md") if item.is_file()),
        key=lambda item: item.stat().st_mtime,
        reverse=True,
    )


def project_info(folder):
    configs = config_files(folder)
    latest = configs[0] if configs else None
    stamp = latest.stat().st_mtime if latest else folder.stat().st_mtime
    return {
        "name": folder.name,
        "folder": folder.name,
        "hasConfig": bool(latest),
        "configFile": latest.name if latest else "",
        "modifiedAt": readable_time(stamp),
        "configCount": len(configs),
    }


def write_atomic(path, content):
    temp = path.with_name(path.name + ".tmp")
    temp.write_text(str(content or ""), encoding="utf-8")
    temp.replace(path)


class ProjectHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        # 保持启动窗口干净；API 错误由响应体返回给前端。
        pass

    def end_headers(self):
        # 静态页面与 API 都不缓存：更新后重新打开即可拿到最新界面，避免旧标签页残留。
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except (TypeError, ValueError):
            raise ValueError("请求长度无效")
        if length <= 0 or length > 8 * 1024 * 1024:
            raise ValueError("请求内容为空或过大")
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("请求内容不是有效的 JSON")
        if not isinstance(data, dict):
            raise ValueError("请求内容格式不正确")
        return data

    def do_GET(self):
        route = (self.path or "").split("?", 1)[0]
        if route == "/api/projects":
            try:
                items = [
                    project_info(child)
                    for child in PROJECTS_DIR.iterdir()
                    if child.is_dir() and not child.is_symlink()
                ]
                items.sort(key=lambda item: item["modifiedAt"], reverse=True)
                self._send_json(200, {"ok": True, "projects": items, "root": "Proj"})
            except OSError as error:
                self._send_json(500, {"ok": False, "error": str(error)})
            return
        # 配置文件只通过 API 读取，不直接对外暴露 Proj 目录。
        if route == "/Proj" or route.startswith("/Proj/"):
            self.send_error(404)
            return
        super().do_GET()

    def do_HEAD(self):
        route = (self.path or "").split("?", 1)[0]
        if route == "/Proj" or route.startswith("/Proj/"):
            self.send_error(404)
            return
        super().do_HEAD()

    def do_POST(self):
        route = (self.path or "").split("?", 1)[0]
        routes = {
            "/api/projects/create": self.create_project,
            "/api/projects/open": self.open_project,
            "/api/projects/save": self.save_project,
            "/api/projects/delete": self.delete_project,
        }
        handler = routes.get(route)
        if not handler:
            self._send_json(404, {"ok": False, "error": "接口不存在"})
            return
        try:
            handler(self._read_json())
        except ValueError as error:
            self._send_json(400, {"ok": False, "error": str(error)})
        except OSError as error:
            self._send_json(500, {"ok": False, "error": str(error)})

    def create_project(self, data):
        name = clean_name(data.get("name"))
        folder = PROJECTS_DIR / name
        if folder.exists():
            raise ValueError("同名项目已存在，请换一个名称")
        folder.mkdir(parents=False)
        try:
            config_name = name + "-" + now_stamp() + "-config.md"
            write_atomic(folder / config_name, data.get("content") or "")
        except Exception:
            shutil.rmtree(folder, ignore_errors=True)
            raise
        self._send_json(200, {"ok": True, "project": project_info(folder)})

    def open_project(self, data):
        folder = project_path(data.get("folder"))
        configs = config_files(folder)
        if not configs:
            info = project_info(folder)
            self._send_json(200, {
                "ok": False,
                "error": "该项目缺少配置文件（*-config.md）",
                "project": info,
            })
            return
        latest = configs[0]
        self._send_json(200, {
            "ok": True,
            "project": project_info(folder),
            "content": latest.read_text(encoding="utf-8"),
            "modifiedAt": readable_time(latest.stat().st_mtime),
        })

    def save_project(self, data):
        folder = project_path(data.get("folder"))
        configs = config_files(folder)
        target = configs[0] if configs else folder / (folder.name + "-" + now_stamp() + "-config.md")
        write_atomic(target, data.get("content") or "")
        self._send_json(200, {
            "ok": True,
            "project": project_info(folder),
            "savedAt": readable_time(target.stat().st_mtime),
        })

    def delete_project(self, data):
        folder = project_path(data.get("folder"))
        shutil.rmtree(folder)
        self._send_json(200, {"ok": True, "folder": folder.name})


def main():
    port = 16678
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            port = 16678
    server = ThreadingHTTPServer(("127.0.0.1", port), ProjectHandler)
    print("H3 热舞分镜工坊本地服务：http://127.0.0.1:%d/index.html" % port)
    print("项目目录：%s" % PROJECTS_DIR)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
