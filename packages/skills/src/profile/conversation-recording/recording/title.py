"""处理异步命名的暂存结果，在父会话安全回调中采纳。"""

import json

from .record import atomic_write, read_directory_metadata, save_main_record, title_basename, with_title_candidate


def title_state(scope):
    """将命名任务的去重标记及待采纳结果保存在对应宿主会话旁。"""
    return scope.transcript.with_suffix(".foundry-title.json")


def read_title_state(scope):
    """核对暂存结果所属的项目及会话。"""
    path = title_state(scope)
    if not path.is_file():
        return {}
    state = json.loads(path.read_bytes())
    if state.get("session") != scope.session or state.get("project") != str(scope.project):
        return {}
    return state


def save_title_state(scope, state):
    """保存本次启动身份及同一任务返回的候选。"""
    value = {**state, "project": str(scope.project), "session": scope.session}
    atomic_write(title_state(scope), json.dumps(value, ensure_ascii=False))


def recover_title_candidate(scope, path, document):
    """把同一会话已核实的命名结果合入主记录，方便安全续写或改名。"""
    pending = read_title_state(scope)
    if path.name != "record.md" or not title_basename(pending.get("title")):
        return document
    metadata = read_directory_metadata(path)
    if metadata.get("session") != scope.session or metadata.get("title"):
        return document
    updated = with_title_candidate(scope, path, document, {
        "title": pending["title"], "parentTurn": pending["turn"], "dispatchCall": pending["task"],
    })
    if updated != document:
        return save_main_record(scope.project, path, updated)
    return updated
