import { expect, test } from '@playwright/test';
import { authenticate, capture, trackProblems, selectControl, choose } from './fixtures/browser-helpers';
import { users } from './fixtures/local-users';

for (const width of [1280, 768, 390, 320]) {
  test(`new console parent layout and real historical images at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const verify = trackProblems(page);
    await authenticate(page, 'parentA');
    await page.goto('/console/home');
    const picker = selectControl(page, '选择孩子');
    await expect(picker).toBeVisible();
    await choose(page, '选择孩子', users.childA.displayName);
    await expect(page.getByText(`${users.childA.displayName}的学习概况`, { exact: true })).toBeVisible();
    await capture(page, `parent-${width}-home`);
    await picker.locator('.n-base-selection').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByText(`${users.childB.displayName}的学习概况`, { exact: true })).toBeVisible();
    await page.goto(`/console/students/${users.childA.id}`);
    await page.getByRole('button', { name: '学习报告', exact: true }).click();
    await expect(page.getByText('单元学习报告', { exact: true })).toBeVisible();
    await choose(page, '曲线天数', '30 天');
    await choose(page, '曲线天数', '90 天');
    await choose(page, '单元学科', '数学');
    await choose(page, '单元册次', '八年级上册');
    await page.getByRole('button', { name: '作答历史', exact: true }).click();
    await page.getByRole('button', { name: '查看原稿、错题与排名' }).click();
    await page.getByRole('button', { name: '查看原稿与点评' }).click();
    await expect(page.getByText('当前保存的手写原稿', { exact: true })).toBeVisible();
    await expect(page.getByText('第二次点评：当前原稿需人工复核')).toBeVisible();
    await expect(page.getByText('第一次点评：中线不要求垂直')).toBeVisible();
    const canvas = page.locator('canvas[aria-label="第 1 页手写原稿"]');
    expect(
      await canvas.evaluate((element: HTMLCanvasElement) =>
        element
          .getContext('2d')!
          .getImageData(0, 0, 800, 1100)
          .data.some((value, index) => index % 4 === 3 && value > 0)
      )
    ).toBe(true);
    await canvas.evaluate(element => element.scrollIntoView({ block: 'start' }));
    await capture(page, `parent-${width}-manuscript`);
    await choose(page, '作业记录类型', '单元拍照答案');
    await page.getByRole('button', { name: '查看答案记录' }).click();
    const image = page.getByRole('img', { name: '所选批改第 1 页作答' });
    await expect(image).toBeVisible();
    expect(await image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth === 80)).toBe(true);
    const latest = await image.getAttribute('src');
    await image.scrollIntoViewIfNeeded();
    await capture(page, `parent-${width}-photo-latest`);
    await choose(page, '批改记录', 0);
    await expect(page.getByText('第一次：角度计算遗漏', { exact: true })).toBeVisible();
    expect((await image.getAttribute('src')) !== latest).toBe(true);
    expect(await image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth === 80)).toBe(true);
    await image.scrollIntoViewIfNeeded();
    await capture(page, `parent-${width}-photo-first`);
    await page.getByRole('button', { name: '查看最近作答' }).click();
    await expect(page.getByText('所选题最近作答', { exact: true })).toBeVisible();
    const ranking = page.locator('[aria-label="匿名课程排名"]');
    const rankingScroll = ranking.locator('.n-scrollbar-container').first();
    await expect(ranking).toBeVisible();
    await ranking.focus();
    await expect(ranking).toBeFocused();
    expect(['auto', 'scroll']).toContain(await rankingScroll.evaluate(element => getComputedStyle(element).overflowX));
    if (width <= 390)
      expect(await rankingScroll.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
    if (await rankingScroll.evaluate(element => element.scrollWidth > element.clientWidth)) {
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => rankingScroll.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
    await ranking.scrollIntoViewIfNeeded();
    await capture(page, `parent-${width}-rankings`);
    await page.goto('/console/account');
    await expect(page.getByRole('textbox', { name: '孩子用户名', exact: true })).toBeVisible();
    await expect(page.getByLabel('孩子密码', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: '孩子用户名', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('孩子密码', { exact: true })).toBeFocused();
    await capture(page, `parent-${width}-account`);
    verify();
  });

  test(`new console administrator search pagination and form layout at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const verify = trackProblems(page);
    await authenticate(page, 'admin');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/console/home');
    await expect(page.getByRole('heading', { name: '工作台', exact: true })).toBeVisible();
    await capture(page, `admin-${width}-home`);
    await page.goto('/console/members');
    const search = page.getByRole('textbox', { name: '姓名或账号', exact: true });
    await search.fill('e2e_page');
    await search.press('Tab');
    const role = selectControl(page, '身份').locator('.n-base-selection');
    await expect.poll(() => role.evaluate(element => element.contains(document.activeElement))).toBe(true);
    await choose(page, '身份', '学生');
    await page.getByRole('button', { name: '搜索', exact: true }).click();
    await expect(page.getByText('共 22 位会员 · 第 1 页', { exact: true })).toBeVisible();
    await page
      .getByRole('navigation', { name: '会员分页' })
      .locator('.n-pagination-item')
      .filter({ hasText: /^2$/ })
      .click();
    await expect(page.getByText('共 22 位会员 · 第 2 页', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('共 22 位会员 · 第 2 页', { exact: true })).toBeVisible();
    await capture(page, `admin-${width}-members`);
    await page.goto(`/console/members/${users.actionParent.id}`);
    await expect(page.getByRole('textbox', { name: '搜索学生账号或姓名', exact: true })).toBeVisible();
    await expect(page.getByLabel('新密码', { exact: true })).toBeVisible();
    await expect(page.getByLabel('确认密码', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '改为学生', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await capture(page, `admin-${width}-role-dialog`);
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.goto('/console/students');
    await expect(page.getByRole('textbox', { name: '姓名或账号', exact: true })).toBeVisible();
    await capture(page, `admin-${width}-students`);
    await page.goto('/console/reports');
    await expect(page.getByRole('textbox', { name: '姓名或账号', exact: true })).toBeVisible();
    await page.goto('/console/rewards');
    await expect(page.getByRole('textbox', { name: '搜索学生或家长', exact: true })).toBeVisible();
    await capture(page, `admin-${width}-rewards`);
    verify();
  });
}
