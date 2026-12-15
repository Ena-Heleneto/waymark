"""为 T011 生成真实归档并验证隔离安装入口的解包边界。"""

import io
import json
import sys
import tarfile
from pathlib import Path, PurePosixPath


def create_archive(destination, description, format_name):
    """在沙箱中按成员清单生成真实 gzip tar，包括用于拒绝测试的成员类型。"""
    archive_format = {"pax": tarfile.PAX_FORMAT, "gnu": tarfile.GNU_FORMAT}[format_name]
    members = json.loads(Path(description).read_text(encoding="utf-8"))
    with tarfile.open(destination, "w:gz", format=archive_format) as archive:
        for member in members:
            info = tarfile.TarInfo(member["name"])
            info.type = member.get("type", "0").encode("ascii")
            info.linkname = member.get("linkname", "")
            info.pax_headers = member.get("pax", {})
            info.mode = 0o755 if info.isdir() else 0o644
            content = member.get("text", "").encode("utf-8")
            info.size = len(content)
            archive.addfile(info, io.BytesIO(content) if info.isfile() else None)


def archive_version_member(members):
    """检查解析扩展后的成员与隐式父目录，返回唯一的普通根 VERSION。"""
    member_names = set()
    paths = {}
    version = None
    for member in members:
        if (
            member.type not in (tarfile.REGTYPE, tarfile.AREGTYPE, tarfile.DIRTYPE)
            or member.issparse()
        ):
            raise ValueError(f"归档成员类型不受支持：{member.name!r}")
        path = PurePosixPath(member.name)
        if (
            path.is_absolute()
            or ".." in path.parts
            or (not path.parts and not member.isdir())
            or any(ord(char) < 32 or ord(char) == 127 for char in member.name)
        ):
            raise ValueError(f"归档成员路径不安全：{member.name!r}")
        if path in member_names:
            raise ValueError(f"归档成员路径重复：{path}")
        member_names.add(path)
        for component in (*path.parents, path):
            key = component.as_posix().casefold()
            entry = (component, component == path and member.isfile())
            if paths.setdefault(key, entry) != entry:
                raise ValueError(f"归档路径冲突：{component}")
        if path == PurePosixPath("VERSION") and member.isfile():
            version = member
    if version is None:
        raise ValueError("归档根缺少普通 VERSION 文件")
    return version


def preflight(archive_path, expected_version, destination):
    """成员和版本全通过后，才用同一解析器解包到私有空目录。"""
    output = Path(destination)
    if not output.is_dir() or any(output.iterdir()):
        raise ValueError("归档必须解到独占空目录")
    with tarfile.open(archive_path, "r:gz", errorlevel=2) as archive:
        members = archive.getmembers()
        version_member = archive_version_member(members)
        with archive.extractfile(version_member) as version_file:
            try:
                version = json.loads(version_file.read().decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as error:
                raise ValueError("VERSION JSON 无效") from error
        if (
            not isinstance(version, dict)
            or not isinstance(version.get("packageVersion"), str)
            or not version["packageVersion"]
            or not isinstance(version.get("releaseTimestamp"), str)
        ):
            raise ValueError("VERSION 字段无效")
        if version["releaseTimestamp"] != expected_version:
            raise ValueError("VERSION 与所选发布版本不匹配")
        archive.extractall(output, members=members, filter="data")


if __name__ == "__main__":
    try:
        {"create": create_archive, "preflight": preflight}[sys.argv[1]](*sys.argv[2:])
    except (OSError, ValueError, tarfile.TarError) as error:
        print(error, file=sys.stderr)
        sys.exit(2)
