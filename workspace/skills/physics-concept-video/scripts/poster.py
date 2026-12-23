"""Render each lesson's first board as intro.webp without starting playback."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from AISys.browser_runtime import launch_browser

ROOT = Path(__file__).resolve().parents[4]


def render(page, folder):
    concept = (ROOT / folder).resolve()
    entry = (concept / 'index.html').resolve()
    if not entry.is_relative_to(ROOT) or concept.name != 'concept' or not entry.is_file():
        raise ValueError(f'需要项目内已有的 concept 目录 {folder}')
    page.goto(entry.as_uri() + '?render=1', wait_until='domcontentloaded')
    if not page.evaluate('window.ready'):
        raise RuntimeError(f'片头尚未就绪 {folder}')
    with page.expect_download(timeout=10000) as result:
        page.evaluate("""async () => {
          renderFrame(0);
          const blob = await new Promise(resolve => document.querySelector('#c').toBlob(resolve,'image/webp',.92));
          if (!blob || blob.type !== 'image/webp') throw Error('WebP export failed');
          const link = document.createElement('a');
          link.download = 'intro.webp';
          link.href = URL.createObjectURL(blob);
          link.click();
        }""")
    poster = concept / 'intro.webp'
    if poster.is_symlink():
        raise ValueError(f'片头路径是符号链接 {poster}')
    result.value.save_as(poster)
    print(poster.relative_to(ROOT), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('concept', nargs='+')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = launch_browser(pw, headless=True)
        try:
            page = browser.new_page()
            for path in args.concept:
                render(page, path)
        finally:
            browser.close()
