"""Local photo preparation and resumable evidence for agent-led grading."""
import argparse
import hashlib
import io
import json
import os
import re
import tempfile
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageOps

ROOT = Path.cwd().resolve()
BASE = ROOT / ".nmai/tmp/exam-grading"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def local(path):
    path = (ROOT / path).resolve()
    check(path.is_relative_to(ROOT), "路径超出项目")
    return path


def file_hash(path):
    with local(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def read(path):
    return json.loads(local(path).read_text(encoding="utf-8-sig"))


def write(path, data):
    path = local(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(data, Image.Image):
        buf = io.BytesIO()
        data.save(buf, "JPEG", quality=95, subsampling=0)
        data = buf.getvalue()
    if not isinstance(data, bytes):
        if not isinstance(data, str):
            data = json.dumps(data, ensure_ascii=False, indent=2)
        data = data.encode("utf-8")
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    os.replace(f.name, path)


def photo(path):
    with Image.open(local(path)) as im:
        return ImageOps.exif_transpose(im).convert("RGB")


def prepare(paths, scope):
    # Preserve original page numbers on a resume, even if attachments are reordered.
    sources = {}
    for path in paths:
        sources.setdefault(file_hash(path), local(path).relative_to(ROOT).as_posix())
    key = hashlib.sha256(json.dumps([scope, sorted(sources)]).encode()).hexdigest()[:20]
    job = local(BASE / key)
    manifest = job / "photos.json"
    hashes = list(read(manifest)) if manifest.exists() else list(sources)
    check(set(hashes) == set(sources), "照片清单不匹配")
    write(manifest, {h: sources[h] for h in hashes})
    for offset in range(0, len(hashes), 9):
        target = job / f"index-{offset // 9 + 1}.jpg"
        if target.exists():
            continue
        group = hashes[offset:offset + 9]
        sheet = Image.new("RGB", (960, 340 * ((len(group) + 2) // 3)), "white")
        draw = ImageDraw.Draw(sheet)
        for i, h in enumerate(group):
            im = photo(sources[h])
            x, y = i % 3 * 320, i // 3 * 340
            draw.text((x + 8, y + 3), f"{offset+i+1}   {im.width} x {im.height}", fill="black")
            im.thumbnail((314, 313))
            sheet.paste(im, (x + 3, y + 22))
        write(target, sheet)
    print(job.relative_to(ROOT), "原图", len(paths), "去重后", len(hashes))
    if (job / "plan.json").exists():
        status(job)


def valid_name(name):
    check(isinstance(name, str) and re.fullmatch("[a-z][a-z0-9_-]{0,39}", name), "批次和图片名用英文小写开头")


def layout(job, spec):
    plan = read(spec)
    target = job / "plan.json"
    check(not target.exists() or read(target) == plan, "已有不同分组，请保留原任务，用新 scope 另开")
    pages = list(read(job / "photos.json").items())
    batches, views = plan["batches"], plan["views"]
    expected = [str(n) for n in plan["questions"]]
    check(expected and len(expected) == len(set(expected)) and all(q.strip() for q in expected), "原题号有空缺或重复")
    assigned = []
    for name, batch in batches.items():
        valid_name(name)
        check(batch["ids"] and batch["views"] and set(batch["views"]) <= views.keys(), "批次缺题号或图片")
        assigned.extend(str(n) for n in batch["ids"])
    check(sorted(assigned) == sorted(expected), "分组有漏题、重复或多余题号")
    grouped = defaultdict(list)
    for name, params in views.items():
        valid_name(name)
        page, clockwise, *box = params
        check(all(type(v) is int for v in params) and 1 <= page <= len(pages)
              and clockwise in (0, 90, 180, 270), "照片编号或顺时针角度无效")
        grouped[page, clockwise].append((name, box))
    for (page, clockwise), crops in grouped.items():
        h, source = pages[page - 1]
        check(file_hash(source) == h, "原图已变化，请重新 prepare")
        im = photo(source).rotate(-clockwise, expand=True)
        if any(box for _, box in crops):
            write(job / "full" / f"{page}-{clockwise}.jpg", im)
        for name, box in crops:
            if box:
                x, y, r, b = box
                check(0 <= x < r <= im.width and 0 <= y < b <= im.height, f"{name} 裁切越界")
            crop = im.crop(box) if box else im
            write(job / "views" / (name + ".jpg"), ImageEnhance.Contrast(crop).enhance(1.12))
    write(target, plan)
    status(job)


def pending(job, plan):
    for name, batch in plan["batches"].items():
        saved = job / name / "saved.json"
        records = read(saved) if saved.exists() else {}
        yield name, batch, records


def status(job):
    plan = read(job / "plan.json")
    print("初筛（未核准）", plan.get("screen", "未记录"))
    for name, batch, records in pending(job, plan):
        todo = [str(i) for i in batch["ids"] if str(i) not in records]
        uncertain = [i for i, row in records.items() if row["state"] == "待核" or row.get("doubt")]
        print(name, "未批", ",".join(todo) or "无", "待核", ",".join(uncertain) or "无",
              "用图", ",".join(batch["views"]) if todo or uncertain else "无需重复查看")


def submit(job, name, source, revise):
    valid_name(name)
    batch = read(job / "plan.json")["batches"][name]
    dest = job / name / "saved.json"
    records = read(dest) if dest.exists() else {}
    rows = read(source)
    check(isinstance(rows, list) and rows, "需要非空的逐题数组")
    seen = set()
    for row in rows:
        q = str(row["id"])
        check(q in map(str, batch["ids"]) and q not in seen, f"题号重复或跨组 {q}")
        seen.add(q)
        check(row["state"] in ("对", "错", "部分", "未答", "待核"), f"判定无效 {q}")
        check(isinstance(row["evidence"], list) and row["evidence"] and
              set(row["evidence"]) <= set(batch["views"]), f"证据图片不在本批次 {q}")
        fields = ["answer", "mark", "reason"]
        if row["state"] in ("错", "部分", "未答"):
            fields.extend(["correct", "topic"])
        for field in fields:
            check(isinstance(row.get(field), str) and row[field].strip(), f"第 {q} 题缺少 {field}")
        check(q not in records or records[q] == row or revise, f"第 {q} 题已保存，复核修订须加 --revise")
        records[q] = row
    if revise and dest.exists() and records != read(dest):
        write(dest.with_name("before-" + file_hash(dest)[:16] + ".json"), dest.read_bytes())
    write(dest, records)
    print(name, "已保存", len(records), "/", len(batch["ids"]))


def report(job, partial):
    plan = read(job / "plan.json")
    records = {q: row for _, _, entries in pending(job, plan) for q, row in entries.items()}
    ids = list(map(str, plan["questions"]))
    missing = [q for q in ids if q not in records]
    check(partial or not missing, "缺题，无法生成全卷报告 " + ", ".join(missing))
    wrong, uncertain, details = [], [], []
    topics = defaultdict(list)
    for q in ids:
        if q not in records:
            continue
        row = records[q]
        state = row["state"]
        if state in ("部分", "错", "未答") and (not row.get("doubt") or row.get("confirmed") is True):
            wrong.append(q)
            topics[row["topic"]].append(q)
        if state == "待核" or row.get("doubt"):
            uncertain.append(q)
        details.extend([f"### 第 {q} 题 · {state}", ""])
        for key, label in [("answer","原答"), ("mark","卷面批注"), ("correct","订正"),
                           ("reason","依据"), ("topic","知识点"), ("doubt","待核")]:
            if row.get(key):
                details.append(f"- **{label}**　{row[key]}")
        details.extend(["- **图源**　" + "、".join(row["evidence"]), ""])
    heading = "分批初稿" if partial else "逐题复核"
    lines = [f"# {plan['title']} · {heading}", "", f"已记录 {len(records)}/{len(ids)} 题。", ""]
    for label, items in [("错题、部分失分和未答",wrong), ("待核（含部分小问）",uncertain), ("未批",missing)]:
        lines.append(f"- **{label}**　" + ("、".join(items) or "无"))
    marks = plan.get("marks")
    if marks:
        subtotal = sum(marks["parts"])
        lines.extend(["", f"卷首读数 {marks['total']}，分栏合计 {subtotal}。"
                      + ("分数不一致，请核对原卷。" if subtotal != marks["total"] else "分数相符。")])
    lines.extend(["", "## 建议复习的知识点", ""])
    for topic, qs in sorted(topics.items(), key=lambda pair: -len(pair[1])):
        lines.append(f"- {topic}（第 {'、'.join(qs)} 题）")
    if not topics:
        lines.append("暂无已确认的失分知识点。")
    lines.extend(["", "## 各题记录", ""] + details)
    path = job / ("draft.md" if partial else "report.md")
    write(path, "\n".join(lines))
    print(path.relative_to(ROOT), "已记录", len(records), "待核", uncertain, "缺题", missing)


def main():
    cli = argparse.ArgumentParser()
    subs = cli.add_subparsers(dest="command", required=True)
    init = subs.add_parser("prepare")
    init.add_argument("images", nargs="+")
    init.add_argument("--scope", default="")
    for command in ("layout", "submit", "status", "report"):
        cmd = subs.add_parser(command)
        cmd.add_argument("job")
        if command == "submit":
            cmd.add_argument("batch")
            cmd.add_argument("--revise", action="store_true")
        if command in ("layout", "submit"):
            cmd.add_argument("file")
        if command == "report":
            cmd.add_argument("--partial", action="store_true")
    args = cli.parse_args()
    if args.command == "prepare":
        return prepare(args.images, args.scope)
    check(re.fullmatch("[0-9a-f]{20}", args.job), "请使用 prepare 返回的 20 位任务号")
    job = local(BASE / args.job)
    if args.command == "layout":
        layout(job, args.file)
    elif args.command == "submit":
        submit(job, args.batch, args.file, args.revise)
    elif args.command == "status":
        status(job)
    else:
        report(job, args.partial)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as error:
        raise SystemExit(f"批改工作区错误：{error}") from None
