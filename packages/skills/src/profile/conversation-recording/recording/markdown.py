"""使用当前项目的 ESLint 格式化即将写入的 Markdown。"""

import json
import re
import subprocess


FENCE_LINE = re.compile(r"^ {0,3}(`{3,}|~{3,})([^\n]*)$", re.M)


def has_project_eslint(project):
    """识别项目根目录的 ESLint 配置，无配置的项目沿用模板。"""
    return any((project / f"eslint.config.{suffix}").is_file()
               for suffix in ("js", "mjs", "cjs", "ts", "mts", "cts"))


def lint_text(project, relative, document):
    """让项目 ESLint 按真实目标路径返回修正稿和剩余问题。"""
    result = subprocess.run(
        ["pnpm", "exec", "eslint", "--fix-dry-run", "--stdin", "--stdin-filename", relative, "--format", "json"],
        cwd=project, input=document, encoding="utf-8", capture_output=True, timeout=15,
    )
    if result.returncode not in (0, 1):
        raise OSError(f"ESLint 退出状态 {result.returncode}")
    report, = json.loads(result.stdout)
    return report


def format_markdown(project, path, document):
    """按项目规则格式化内存稿，按需转义展示正文中的引文字符。"""
    relative = str(path.relative_to(project))
    document = document.replace("\r\n", "\n").replace("\r", "\n")
    try:
        report = lint_text(project, relative, document)
        errors = {item.get("ruleId") for item in report["messages"] if item["severity"] == 2}
        if errors == {"slop/no-em-dash"}:
            document = document.replace("\u2014", "&#8212;")
            report = lint_text(project, relative, document)
        if report.get("errorCount"):
            rules = {item.get("ruleId") or "Markdown 解析" for item in report["messages"] if item["severity"] == 2}
            raise OSError("ESLint 报告 " + "、".join(sorted(rules)))
        return report.get("output", document)
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        raise OSError(f"项目 ESLint 处理记录失败：{relative}（{error}）") from error


def close_fence(value):
    """闭合展示正文中的开放围栏，避免它吞入后续记录标记。"""
    opened = None
    for match in FENCE_LINE.finditer(value):
        marker, info = match.groups()
        if opened is None:
            if marker[0] == "~" or "`" not in info:
                opened = marker
        elif marker.startswith(opened) and not info.strip():
            opened = None
    return value + "\n" + opened if opened else value
