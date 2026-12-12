import json
import os
import subprocess
import collections

out = subprocess.run(
    ["gh", "issue", "list", "--state", "all", "--limit", "300", "--json", "number,title,body"],
    capture_output=True, text=True,
).stdout
files = collections.defaultdict(dict)
for it in json.loads(out or "[]"):
    title = (it.get("title") or "").strip()
    if not title.startswith("LIBFILE:"):
        continue
    parts = title.split(":")
    if len(parts) != 3 or not parts[2].isdigit():
        continue
    files[parts[1]][int(parts[2])] = it.get("body") or ""
for path, chunks in files.items():
    data = "".join(chunks[i] for i in sorted(chunks))
    folder = os.path.dirname(path)
    if folder:
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(data)
    print("wrote", path, len(data))
