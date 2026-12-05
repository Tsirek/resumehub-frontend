import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';
const executablePath = process.env.E2E_CHROME_PATH;
const githubProfile = process.env.E2E_GITHUB_PROFILE ?? 'https://github.com/Tsirek';
const githubRepo = process.env.E2E_GITHUB_REPO ?? 'resumehub-frontend';
const api = base + '/api/v1';
const capabilities = await fetch(api + '/capabilities');
assert.ok(capabilities.ok, 'Запустите фронтенд и demo-бэкенд перед тестом.');
const { github_report_mode, vacancy_adaptation } = await capabilities.json();
assert.equal(github_report_mode, 'demo', 'Для теста требуется demo Core.');
assert.equal(vacancy_adaptation, true, 'Для теста требуется бэкенд с адаптацией.');

const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(15000);
const pageErrors = [];
const failedResponses = [];
page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('response', (response) => {
  const { pathname } = new URL(response.url());
  if (response.status() >= 400 && pathname.startsWith('/api/')) {
    failedResponses.push(`${response.request().method()} ${pathname}: ${response.status()}`);
  }
});
// Все подтверждения ниже относятся только к данным, созданным этим тестом.
page.on('dialog', (dialog) => void dialog.accept());

const email = `e2e-${crypto.randomUUID()}@example.com`;
const password = crypto.randomUUID();
const button = (name, root = page) => root.getByRole('button', { name, exact: true });
const label = (name, root = page) => root.getByLabel(name, { exact: true });
const shown = (text, root = page) => root.getByText(text, { exact: true }).waitFor();
const go = (path) => page.goto(base + path);
const report = (stage) => process.stdout.write(stage + '\n');

async function login() {
  await label('Email').fill(email);
  await label('Пароль').fill(password);
  await button('Войти в аккаунт').click();
  await page.waitForURL(/\/app\//);
}

async function changeAndWait(method, url, action) {
  const expected = page.waitForResponse((response) =>
    response.request().method() === method && new URL(response.url()).pathname === url,
  );
  await action();
  const response = await expected;
  assert.ok(response.ok(), `${method} ${url}: ${response.status()} ${await response.text()}`);
  return response;
}

async function png(filename) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d');
    context.fillStyle = '#4a64ec';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  return { name: filename, mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') };
}

async function verifyImage(name) {
  await page.waitForFunction((alt) =>
    [...document.images].some((image) => image.alt === alt && image.complete && image.naturalWidth > 0),
    name,
    { timeout: 25000 },
  );
}

try {
  await go('/app/projects?tab=tasks');
  await page.waitForURL('**/login');
  await go('/register');
  await label('Имя').fill('E2E Пользователь');
  await label('Email').fill(email);
  await label('Пароль').fill(password);
  await label('Подтверждение пароля').fill(password);
  await button('Создать аккаунт').click();
  await page.waitForURL(/\/app\//);
  await button('Выйти из аккаунта').click();
  await page.waitForURL('**/login');
  await go('/app/projects?tab=tasks');
  await page.waitForURL('**/login');
  await login();
  await page.waitForURL('**/app/projects?tab=tasks');
  const refresh = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/v1/refresh' && response.request().method() === 'POST',
  );
  await page.evaluate(() => sessionStorage.setItem('rh_token', 'invalid-e2e-token'));
  await page.reload();
  assert.ok((await refresh).ok(), 'Сессия должна обновиться через refresh-токен.');
  await shown('Задач пока нет');
  report('Регистрация, вход, выход, защищённый URL и обновление сессии');

  await go('/app/profile');
  await label('Имя и фамилия').fill('Профиль E2E');
  await label('Специализация').fill('Frontend');
  await label('О себе').fill('Разрабатываю интерфейсы.');
  await button('Сохранить профиль').click();
  await shown('Профиль сохранён');
  await page.reload();
  assert.equal(await label('Имя и фамилия').inputValue(), 'Профиль E2E');
  report('Создание и повторная загрузка профиля');

  await go('/app/resumes');
  await shown('Пока нет резюме');
  await button('Создать резюме').click();
  const nameForm = page.getByRole('dialog');
  await label('Название', nameForm).fill('Резюме E2E');
  await button('Создать', nameForm).click();
  await button('Переименовать резюме «Резюме E2E»').click();
  await label('Название', nameForm).fill('Frontend E2E');
  await button('Сохранить', nameForm).click();
  const open = page.getByRole('link', { name: 'Открыть резюме «Frontend E2E»', exact: true });
  const resumePath = await open.getAttribute('href');
  assert.ok(resumePath);
  await open.click();
  await page.waitForURL(base + resumePath);
  const resumeId = resumePath.split('/').at(-1);
  assert.equal(await label('Имя и фамилия').inputValue(), 'Профиль E2E');
  await label('Желаемая должность').fill('Frontend-разработчик');
  await shown('Сохранено');
  await button('Навыки').click();
  await label('Новый навык').fill('React');
  await label('Новый навык').press('Enter');
  await shown('Сохранено');
  await page.reload();
  await button('Удалить навык React').waitFor();
  report('Создание, переименование и автосохранение резюме');

  await button('Изображения').click();
  await label('Файлы галереи').setInputFiles(await png('gallery-e2e.png'));
  await verifyImage('gallery-e2e.png');
  await button('В аватар').click();
  await verifyImage('Аватар резюме');
  await button('Убрать аватарку').click();
  await button('Загрузить аватарку').waitFor();
  await label('Файл аватарки').setInputFiles(await png('avatar-e2e.png'));
  await button('Заменить аватарку').waitFor();
  await verifyImage('Аватар резюме');
  const downloadEvent = page.waitForEvent('download');
  await button('PDF').click();
  const download = await downloadEvent;
  assert.match(download.suggestedFilename(), /\.pdf$/);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.match(bytes.toString('latin1'), /\/Subtype\s*\/Image/, 'PDF должен содержать аватарку.');
  await button('Удалить gallery-e2e.png').click();
  await button('Удалить gallery-e2e.png').waitFor({ state: 'detached' });
  report('Галерея, выбор и загрузка аватарки, PDF с изображением');

  await go('/app/responses');
  await button('+ Добавить вакансию').click();
  const vacancyForm = page.getByRole('dialog');
  await vacancyForm.getByLabel('Компания').fill('Компания E2E');
  await vacancyForm.getByLabel('Должность').fill('Frontend');
  await label('Описание вакансии', vacancyForm).fill('Требуются React и TypeScript');
  await label('Снимок резюме', vacancyForm).selectOption({ label: 'Frontend E2E' });
  const vacancyResponse = await changeAndWait('POST', '/api/v1/vacancies', () => button('Сохранить', vacancyForm).click());
  const vacancy = await vacancyResponse.json();
  await shown('Снимок резюме: Frontend E2E');
  await button('Снимок резюме').click();
  const snapshot = page.getByRole('dialog');
  await shown('React', snapshot);
  await button('Закрыть', snapshot).last().click();
  const card = page.getByRole('listitem').filter({ hasText: 'Компания E2E' });
  await changeAndWait('PATCH', '/api/v1/vacancies/' + vacancy.id, () =>
    label('Статус', card).selectOption('sent'),
  );
  await page.reload();
  await card.waitFor();
  assert.equal(await label('Статус', card).inputValue(), 'sent');
  await page.getByRole('link', { name: 'Анализировать вакансию', exact: true }).click();
  assert.equal(await label('Текст вакансии').inputValue(), 'Требуются React и TypeScript');
  assert.equal(await label('Резюме').inputValue(), resumeId);
  await button('Анализировать вакансию').click();
  await shown('Указано в резюме');
  await shown('Не найдено в резюме');
  await button('Создать копию для правок').click();
  await page.getByRole('link', { name: 'Открыть копию в новой вкладке' }).waitFor();
  report('Отклики, статусы, снимки, адаптация и копия резюме');

  await go('/app/projects');
  await label('Ссылка на публичный профиль').fill(githubProfile);
  await button('Показать репозитории').click();
  const repository = page.getByRole('checkbox', { name: new RegExp(githubRepo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
  await repository.press('Space');
  assert.ok(await repository.isChecked());
  await button('Сформировать отчёт').click();
  await button('Запустить генерацию').click();
  const tasks = page.getByRole('tabpanel', { name: /Фоновые задачи/ });
  await tasks.getByRole('heading', { name: 'Анализ репозиториев' }).waitFor();
  await tasks.locator('[aria-current="step"]').filter({ hasText: 'Готово' }).waitFor({ timeout: 45000 });
  await button('Мой общий отчёт', tasks).click();
  await shown('Текущий отчёт');
  report('GitHub API, RabbitMQ, воркер, demo Core и получение отчёта');

  await go('/app/responses');
  await button('Удалить вакансию Компания E2E').click();
  await shown('Вы ещё не добавили вакансии');
  await go('/app/resumes');
  await button('Удалить резюме «Frontend E2E (копия)»').click();
  await button('Удалить резюме «Frontend E2E (копия)»').waitFor({ state: 'detached' });
  await button('Удалить резюме «Frontend E2E»').click();
  await shown('Пока нет резюме');
  assert.deepEqual(pageErrors, []);
  report('Удаление тестовых данных и проверка ошибок JavaScript');

  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/app/projects', '/app/resumes', '/app/responses', '/app/adaptation']) {
    await go(path);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const [viewport, width] = await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]);
    assert.ok(width <= viewport, `${path}: содержимое шире мобильного экрана (${width} > ${viewport})`);
  }
  report('Проверка кабинета на мобильном экране');
} catch (error) {
  console.error('Страница:', page.url());
  console.error('Ошибки API:', failedResponses);
  throw error;
} finally {
  await browser.close();
}
