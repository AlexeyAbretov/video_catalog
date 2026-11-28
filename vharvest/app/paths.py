from urllib.parse import quote


def _parts(relative: str) -> list[str]:
    return [part for part in relative.replace("\\", "/").split("/") if part and part != "."]


def parent_relative(relative: str) -> str:
    parts = _parts(relative)
    if len(parts) <= 1:
        return ""
    return "/".join(parts[:-1])


def file_relative_path(relative_path: str, file_name: str) -> str:
    """Путь до файла на шаре: в каталоге должен быть и каталог, и имя файла."""
    rel = relative_path.replace("\\", "/").strip()
    base = file_name.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not base:
        return rel
    parts = _parts(rel)
    if not parts:
        return base
    if parts[-1] == base:
        return "/".join(parts)
    return "/".join([*parts, base])


def parent_dir_name(relative: str) -> str:
    parts = _parts(parent_relative(relative))
    if not parts:
        return ""
    return parts[-1]


def unc_path(host: str, share: str, relative: str) -> str:
    tail = "\\".join(_parts(relative))
    base = f"\\\\{host}\\{share}"
    if not tail:
        return base
    return base + "\\" + tail


def smb_url(host: str, share: str, relative: str) -> str:
    chunks = [quote(share, safe="")]
    chunks.extend(quote(part, safe="") for part in _parts(relative))
    return f"smb://{host}/" + "/".join(chunks)


def smb_dir_url(host: str, share: str, relative: str) -> str:
    url = smb_url(host, share, relative)
    if not url.endswith("/"):
        url += "/"
    return url


def mac_mount_path(share: str, relative_path: str, file_name: str) -> str:
    file_rel = file_relative_path(relative_path, file_name)
    segments = [share, *_parts(file_rel)]
    return "/Volumes/" + "/".join(segments)


def playlist_filename(file_name: str) -> str:
    base = file_name.replace("\\", "/").rsplit("/", 1)[-1].strip()
    dot = base.rfind(".")
    stem = base[:dot] if dot > 0 else base
    stem = " ".join(stem.replace("\r", " ").replace("\n", " ").split()).strip(" .")
    if not stem:
        return "movie.m3u"
    return stem + ".m3u"


def safe_m3u_title(title: str, file_name: str) -> str:
    raw = (title or file_name or "movie").replace("\r", " ").replace("\n", " ")
    raw = raw.replace("#", "").replace(",", " - ")
    compact = " ".join(raw.split()).strip()
    return compact[:240] or "movie"


def m3u_body_unc(target: str, title: str, file_name: str) -> str:
    safe = safe_m3u_title(title, file_name)
    return f"\ufeff#EXTM3U\n#EXTINF:-1,{safe}\n{target}\n"


def strm_body(target: str) -> str:
    # Одна строка smb:// — VLC на macOS режет UNC/m3u с пробелами до папки.
    return f"{target.strip()}\n"


def stream_filename(file_name: str) -> str:
    name = playlist_filename(file_name)
    if name.endswith(".m3u"):
        return name[:-4] + ".strm"
    return "movie.strm"
