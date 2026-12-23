"""Conversation-only textbook preview and confirmed PDF downloads."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import re
import sys
import time
import unicodedata
from urllib.parse import parse_qs, urlsplit
import uuid

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / '.nmai/tmp/textbook-download'
DEST = ROOT / '教材/电子课本'
# Use only the project's existing bounded HTTP client and official data endpoints.
sys.path.insert(0, str(ROOT / 'tools/suke-textbooks'))
from core import DownloadError, fetch
from provider import ALLOWED_HOSTS, DETAIL_BASE, INDEX_URL, read_json, source_pdf

UID = re.compile(r'[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}')


def link_id(link):
    u = urlsplit(link)
    ids = parse_qs(u.query, keep_blank_values=True).get('contentId', [])
    if (u.scheme != 'https' or u.netloc != 'basic.smartedu.cn' or u.path.rstrip('/') != '/tchMaterial/detail'
            or len(ids) != 1 or not UID.fullmatch(ids[0])):
        raise DownloadError('请使用智慧教育平台电子教材详情链接')
    return ids[0]


def entry(record):
    tags = {t.get('tag_dimension_id'): t.get('tag_name') for t in record.get('tag_list', [])}
    uid = record.get('id', '')
    title = record.get('title') or record.get('global_title', {}).get('zh-CN','')
    if not UID.fullmatch(uid) or record.get('status') != 'ONLINE' or not title:
        return None
    fields = {k:tags.get(v) or '' for k,v in zip(('stage','subject','edition','grade','term'),
                                                ('zxxxd','zxxxk','zxxbb','zxxnj','zxxcc'))}
    return dict(fields, id=uid, title=title, updated=record.get('update_time'),
                publisher='、'.join(p.get('name','') for p in record.get('provider_list',[])))


def detail(uid):
    if not UID.fullmatch(uid):
        raise DownloadError('教材编号无效')
    raw = read_json(DETAIL_BASE + uid + '.json')
    book = entry(raw)
    if not book or book['id'] != uid:
        raise DownloadError('暂未找到对应教材')
    return book, raw


def catalog(refresh):
    path = CACHE / 'catalog.json'
    if not refresh and path.is_file() and time.time()-path.stat().st_mtime < 86400:
        return json.loads(path.read_text(encoding='utf-8'))
    parts = read_json(INDEX_URL)['urls']
    parts = parts.split(',') if isinstance(parts,str) else parts
    if not 1 <= len(parts) <= 30:
        raise DownloadError('官方目录结构异常')
    books = {}
    for part in parts:
        for record in read_json(part):
            book = entry(record)
            if book:
                books[book['id']] = book
    if not books:
        raise DownloadError('官方书目为空')
    tmp = CACHE / (uuid.uuid4().hex+'.tmp')
    tmp.write_text(json.dumps(list(books.values()),ensure_ascii=False),encoding='utf-8')
    tmp.replace(path)
    return list(books.values())


def search(query, books):
    text = unicodedata.normalize('NFKC', query)
    text = re.sub(r'给我|帮我|我想|我要|请|下载|查找|找一下|批量|整套|全部|电子版|电子课本|教材|教科书|的|年级|[，、,。和与\s]', '', text)
    text = text.translate(str.maketrans('123456789', '一二三四五六七八九'))
    text = re.sub(r'初([一二三])', lambda m: '七八九'['一二三'.index(m[1])], text)
    digits = '一二三四五六七八九'
    text = re.sub(r'([一二三四五六七八九])[-至到]([一二三四五六七八九])',
                  lambda m: digits[digits.index(m[1]):digits.index(m[2])+1] or m[0], text)
    grades = set(text) & set(digits)
    terms = set(text) & set('上下')
    text = re.sub('[一二三四五六七八九上下册]', '', text)
    if not text and not grades:
        raise DownloadError('请输入版别、学科或教材链接')
    for field in ('stage', 'edition', 'subject'):
        options = {b.get(field) for b in books if b.get(field)}
        match = max((s for s in options if s in text), key=len, default='')
        if match:
            books = [b for b in books if b.get(field) == match]
            text = text.replace(match, '')
    found = []
    for b in books:
        if grades and b.get('grade','')[:1] not in grades:
            continue
        if len(terms) == 1 and not b.get('term','').startswith(next(iter(terms))):
            continue
        if text and text.lower() not in ''.join(b.get(k,'') for k in ('title','edition','publisher','subject')).lower():
            continue
        found.append(b)
    found.sort(key=lambda b: (digits.find(b.get('grade','')[:1]), b.get('term',''), b.get('edition','')))
    missing = grades - {b.get('grade','')[:1] for b in found}
    return found, '、'.join(d+'年级' for d in digits if d in missing)


def filename(name):
    name = name.translate(str.maketrans('\\/:*?"<>|', '＼／：＊？＂＜＞｜'))
    name = re.sub(r'[\x00-\x1f]', '_', name)[:110].rstrip(' .') or 'download'
    return '_' + name if re.match(r'^(CON|AUX|NUL|PRN|COM\d|LPT\d)(\.|$)',name,re.I) else name


def paths(books):
    counts = Counter(b['title'].casefold() for b in books)
    used = set()
    result = {}
    for b in books:
        folder = Path(*(filename(b[k]) for k in ('stage','subject','edition') if b.get(k)))
        name = b['title']
        if counts[name.casefold()] > 1 and b.get('edition'):
            name = '[' + b['edition'] + '] ' + name
        stem = filename(name)
        target = folder / (stem + '.pdf')
        n = 2
        while str(target).casefold() in used:
            target = folder / f'{stem} ({n}).pdf'
            n += 1
        used.add(str(target).casefold())
        result[b['id']] = target
    return result


def cover(item):
    folder, book, num, single = item
    paths = {}
    try:
        live, raw = detail(book['id'])
        book.update(live)
        slides = raw.get('custom_properties',{}).get('preview',{})
        pages = {'front':'1'}
        if single:
            try:
                sizes = source_pdf(raw)['requirements']
                pages['back'] = next(str(x['value']) for x in sizes if x.get('name') == 'pagesize' and int(x['value'])>1)
            except (DownloadError, StopIteration, ValueError):
                pass
        for side, page in pages.items():
            url = slides.get('Slide'+page)
            if not url:
                continue
            data = fetch(url, ALLOWED_HOSTS, limit=12*1024*1024)['data']
            with Image.open(BytesIO(data)) as im:
                preview = ImageOps.contain(im.convert('RGB'),(650,880))
                target = folder / f'{num:02}-{side}.jpg'
                preview.save(target,quality=92)
                paths[side] = target.name
    except (OSError, ValueError, KeyError, Image.DecompressionBombError) as err:
        paths['notice'] = str(err) if isinstance(err,DownloadError) else type(err).__name__
    return paths


def sheet(folder, books, start):
    subset = books[start:start+12]
    cols = min(4,len(subset))
    image = Image.new('RGB',(cols*280,((len(subset)+cols-1)//cols)*405),'#f5f6f7')
    draw = ImageDraw.Draw(image)
    for i,b in enumerate(subset):
        x,y = (i%cols)*280,(i//cols)*405
        if b.get('front'):
            with Image.open(folder/b['front']) as im:
                small = ImageOps.contain(im,(256,360))
                image.paste(small,(x+(280-small.width)//2,y+10))
        draw.text((x+140,y+385),str(start+i+1),fill='#162933',anchor='mm',font_size=21)
    name = f'covers-{start//12+1}.jpg'
    image.save(folder/name,quality=92)
    return name


def preview(args):
    if '://' in args.query:
        books = [dict(id=i) for i in dict.fromkeys(link_id(s) for s in args.query.split())]
        missing = ''
    else:
        books,missing = search(args.query,catalog(args.refresh))
    if not books:
        raise DownloadError('未找到对应书目，请补充版别、学科或官网详情链接')
    if len(books)>60:
        raise DownloadError(f'匹配到 {len(books)} 本，请补充学段或版别缩小范围')
    folder = CACHE / uuid.uuid4().hex[:12]
    folder.mkdir()
    with ThreadPoolExecutor(max_workers=4) as pool:
        pictures=list(pool.map(cover,[(folder,b,n,len(books)==1) for n,b in enumerate(books,1)]))
    for b,images in zip(books,pictures):
        b.update(images)
    if any(not b.get('title') for b in books):
        raise DownloadError('教材详情读取失败，请检查链接或稍后重试')
    images = ([books[0][side] for side in ('front','back') if side in books[0]] if len(books)==1
              else [sheet(folder,books,i) for i in range(0,len(books),12)])
    (folder/'selection.json').write_text(json.dumps(books,ensure_ascii=False,indent=2),encoding='utf-8')
    print('selection',folder.name,'folder',folder.relative_to(ROOT))
    print('images',*images)
    if len(books)==1 and 'back' not in books[0]:
        print('未取得官方封底')
    if missing:
        print('未找到',missing)
    for i,b in enumerate(books,1):
        print(i,b['edition'],b['title'],'' if b.get('front') else '封面不可用',b.get('notice',''))


def official_page(uid):
    return ('https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId='
            +uid+'&catalogType=tchMaterial&subCatalog=dzjc')


def receive(page, uid, temp):
    """Let the platform handle authentication. Only receive a user-initiated download."""
    try:
        page.goto(official_page(uid),wait_until='commit',timeout=45000)
        page.bring_to_front()
        with page.expect_download(timeout=240000) as action:
            print('请在官网窗口登录并选择下载',flush=True)
        download=action.value
        if link_id(page.url)!=uid:
            download.cancel()
            raise DownloadError('当前页面不是所选教材')
        download.save_as(temp)
    except Exception as e:
        raise DownloadError('未接收到所选教材的官网下载（'+type(e).__name__+'）') from None


def save(book, target, page=None):
    if not target.resolve().is_relative_to(DEST.resolve()) or not DEST.resolve().is_relative_to(ROOT):
        raise DownloadError('下载路径无效')
    live,raw = detail(book['id'])
    if any(book.get(k)!=live.get(k) for k in ('title','updated','edition','stage','subject')):
        raise DownloadError('官方书目已变，请重新展示封面确认')
    source = source_pdf(raw)
    if target.exists():
        if source.get('size') and target.stat().st_size == source['size']:
            with target.open('rb') as f:
                if f.read(5)==b'%PDF-':
                    return '已有同名 PDF'
        raise DownloadError('已有同名文件，未覆盖')
    tmp = CACHE / (uuid.uuid4().hex+'.part')
    try:
        urls = [None] if page is not None else list(dict.fromkeys(source['urls']))[:3]
        for url in urls:
            try:
                if page is None:
                    fetch(url,ALLOWED_HOSTS,destination=tmp,limit=1024**3)
                else:
                    receive(page,book['id'],tmp)
                with tmp.open('rb') as f:
                    if f.read(5)!=b'%PDF-' or (source.get('size') and tmp.stat().st_size!=source['size']):
                        raise DownloadError('未取得完整 PDF')
                break
            except DownloadError as exc:
                if 'HTTP 401' in str(exc) or 'HTTP 403' in str(exc):
                    raise DownloadError('需要官网登录授权') from None
                if url == urls[-1]:
                    raise
        target.parent.mkdir(parents=True,exist_ok=True)
        tmp.rename(target)
        return '已下载'
    finally:
        tmp.unlink(missing_ok=True)


def download(args):
    if not re.fullmatch('[a-f0-9]{12}',args.selection):
        raise DownloadError('无效选择编号')
    selection = CACHE / args.selection / 'selection.json'
    if not selection.resolve().is_relative_to(CACHE.resolve()) or not selection.is_file():
        raise DownloadError('找不到上次展示的书目，请重新展示')
    books=json.loads(selection.read_text(encoding='utf-8'))
    if args.pick!='all':
        numbers=list(dict.fromkeys(int(n) for n in args.pick.split(',')))
        if not numbers or min(numbers)<1 or max(numbers)>len(books):
            raise DownloadError('编号不在本次书目中')
        books=[books[n-1] for n in numbers]
    if args.official:
        from playwright.sync_api import sync_playwright
        from AISys.browser_runtime import launch_browser
        with sync_playwright() as playwright:
            browser=launch_browser(playwright,headless=False)
            try:
                return transfer(books,browser.new_page(accept_downloads=True))
            finally:
                browser.close()
    return transfer(books)


def transfer(books,page=None):
    targets=paths(books)
    failed=0
    for b in books:
        try:
            target=DEST/targets[b['id']]
            print(save(b,target,page),target.relative_to(ROOT))
        except (OSError,ValueError) as e:
            failed+=1
            print(b['title'],str(e) if isinstance(e,DownloadError) else type(e).__name__,
                  official_page(b['id']))
    return 1 if failed else 0


def main():
    parser=argparse.ArgumentParser()
    commands=parser.add_subparsers(dest='action',required=True)
    preview_cmd=commands.add_parser('preview')
    preview_cmd.add_argument('query')
    preview_cmd.add_argument('--refresh',action='store_true')
    save_cmd=commands.add_parser('download')
    save_cmd.add_argument('selection')
    save_cmd.add_argument('--confirmed',action='store_true',required=True)
    save_cmd.add_argument('--official',action='store_true')
    save_cmd.add_argument('--pick',required=True,help='all or comma-separated displayed numbers')
    args=parser.parse_args()
    if not CACHE.resolve().is_relative_to(ROOT):
        raise DownloadError('缓存目录无效')
    CACHE.mkdir(parents=True,exist_ok=True)
    return preview(args) if args.action=='preview' else download(args)


if __name__=='__main__':
    try:
        sys.exit(main())
    except (OSError,ValueError,KeyError) as exc:
        print(str(exc) if isinstance(exc,DownloadError) else type(exc).__name__)
        sys.exit(1)
