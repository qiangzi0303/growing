"""Read-only checks for the project's steps.json interactive video format."""
import argparse
import json
import math
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def text(value):
    return isinstance(value, str) and bool(value.strip())


def check(steps, timed=False):
    require(isinstance(steps, list) and steps, '需要至少一个考核点')
    total, clips, end = 0, 0, 0
    for index, step in enumerate(steps, 1):
        prefix = f'第{index}步 '
        require(isinstance(step, dict), prefix + '应为对象')
        for field in ('part', 'name', 'given', 'ask'):
            require(text(step.get(field)), prefix + '缺少 ' + field)
        points, key = step.get('points'), step.get('key')
        require(type(points) is int and points > 0, prefix + '分值应为正整数')
        total += points
        choices, hints = step.get('options'), step.get('hints')
        require(isinstance(choices, list) and len(choices) == 4 and all(map(text, choices))
                and len({s.strip() for s in choices}) == 4, prefix + '需要四个不同选项')
        require(type(key) is int and 0 <= key < 4, prefix + '正确项索引应为 0 至 3')
        require(isinstance(hints, list) and len(hints) == 4 and hints[key] == ''
                and all(text(h) for j, h in enumerate(hints) if j != key),
                prefix + '逐项提供错误提示，正确项留空')
        for phase in ('intro', 'proof'):
            rows = step.get(phase)
            require(isinstance(rows, list) and rows, prefix + '缺少 ' + phase)
            for n, row in enumerate(rows, 1):
                where = f'{prefix}{phase} 第{n}句'
                size = 2 if phase == 'intro' else 3
                require(isinstance(row, list) and len(row) == (5 if timed else size)
                        and all(map(text, row[:size])), where + '场景、口播或板书格式错误')
                if timed:
                    start, stop = row[3:]
                    require(all(type(v) in (float, int) and math.isfinite(v) for v in (start, stop))
                            and end <= start < stop, where + '时间轴重叠或时长无效')
                    end = stop
                clips += 1
    require(total == 100, f'各步合计 {total} 分，应为 100 分')
    return len(steps), clips, end


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--built', action='store_true')
    args = parser.parse_args()

    def local(name):
        path = (args.directory / name).resolve()
        require(path.is_relative_to(Path.cwd().resolve()), '只检查项目内文件')
        return path

    steps = json.loads(local('steps.json').read_text(encoding='utf-8-sig'))
    count, clips, _ = check(steps)
    summary = f'{count} 个考核点，100 分，{clips} 段口播'
    if args.built:
        timeline = json.loads(local('timeline.json').read_text(encoding='utf-8-sig'))
        _, _, end = check(timeline, timed=True)
        for step in timeline:
            step['intro'] = [row[:2] for row in step['intro']]
            step['proof'] = [row[:3] for row in step['proof']]
        require(timeline == steps, '时间轴与当前讲稿或题目不一致，请重新构建')
        size = local('lesson.html').stat().st_size
        require(0 < size <= 25 * 1024 * 1024, 'HTML 大小不符合后台限制')
        summary += f'，{end:.3f} 秒，{size} 字节'
    print(summary)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError) as error:
        raise SystemExit(str(error)) from None
