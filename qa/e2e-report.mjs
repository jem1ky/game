import { chromium } from 'playwright'

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const runId = Date.now()
const email = `qa_${runId}@example.com`
const nickname = `qa_${runId}`
const fullName = `QA User ${runId}`
const oldPassword = 'Passw0rd!'
const newPassword = 'Passw0rd!2'
const sentMessage = `qa-message-${runId}`

const results = []

const addResult = (name, status, details = '') => {
  results.push({ name, status, details })
}

const launchBrowser = async () => {
  const channels = ['msedge', 'chrome']

  for (const channel of channels) {
    try {
      const browser = await chromium.launch({ headless: true, channel })
      return { browser, channel }
    } catch {
      // try next channel
    }
  }

  // Fallback: this requires installed Playwright browser
  const browser = await chromium.launch({ headless: true })
  return { browser, channel: 'playwright-chromium' }
}

const expectVisible = async (locator, message) => {
  await locator.waitFor({ state: 'visible', timeout: 5000 })
  addResult(message, 'passed')
}

const expectTextVisible = async (page, text, message) => {
  await page.getByText(text).waitFor({ state: 'visible', timeout: 5000 })
  addResult(message, 'passed')
}

const run = async () => {
  let browser
  let channel = 'unknown'

  try {
    const launch = await launchBrowser()
    browser = launch.browser
    channel = launch.channel
    addResult('Browser launch', 'passed', `channel=${channel}`)

    const context = await browser.newContext()
    const page = await context.newPage()

    await page.goto(baseUrl, { waitUntil: 'networkidle' })
    await expectTextVisible(page, 'Добро пожаловать', 'Choice screen is shown')

    await page.getByRole('button', { name: 'Вход в аккаунт' }).click()
    await expectTextVisible(page, 'Вход в аккаунт', 'Login screen opens from choice')

    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Пароль').fill(oldPassword)
    await page.getByRole('button', { name: 'Войти' }).click()
    await expectTextVisible(page, 'Аккаунт не найден. Сначала пройди регистрацию.', 'Login shows no-account message')

    await page.getByRole('button', { name: 'Нет аккаунта? Регистрация' }).click()
    await expectTextVisible(page, 'Регистрация', 'Registration screen opens from login')

    await page.getByLabel('Имя').fill(fullName)
    await page.getByLabel('Ник').fill(nickname)
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Пароль').fill(oldPassword)
    await page.getByRole('button', { name: 'Создать профиль' }).click()

    await expectVisible(page.locator('.sidebar__title'), 'Messenger opens after registration')
    await expectTextVisible(page, 'Pulse Chat', 'Sidebar title is visible')

    await page.getByRole('button', { name: 'Сменить пароль' }).click()
    await expectTextVisible(page, 'Смена пароля', 'Change password modal opens')

    await page.getByLabel('Текущий пароль', { exact: true }).fill(oldPassword)
    await page.getByLabel('Новый пароль', { exact: true }).fill(newPassword)
    await page.getByLabel('Повтори новый пароль', { exact: true }).fill(newPassword)
    await page.getByRole('button', { name: 'Сохранить пароль' }).click()

    await page.locator('.password-modal__card').waitFor({ state: 'hidden', timeout: 5000 })
    addResult('Password changed', 'passed')

    await page.getByRole('button', { name: 'Выйти' }).click()
    await expectTextVisible(page, 'Добро пожаловать', 'Returned to choice screen after logout')

    await page.getByRole('button', { name: 'Вход в аккаунт' }).click()
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Пароль').fill(oldPassword)
    await page.getByRole('button', { name: 'Войти' }).click()
    await expectTextVisible(page, 'Неверный email или пароль.', 'Old password is rejected after password change')

    await page.getByLabel('Пароль').fill(newPassword)
    await page.getByRole('button', { name: 'Войти' }).click()
    await expectVisible(page.locator('.conversation__messages'), 'Login with new password works')

    const input = page.getByLabel('Текст сообщения')
    await input.fill(sentMessage)
    await page.getByRole('button', { name: 'Отправить' }).click()

    await page
      .locator('.conversation__messages .bubble--me p', { hasText: sentMessage })
      .last()
      .waitFor({ state: 'visible', timeout: 5000 })
    addResult('Message sending works', 'passed')

    const beforeCount = await page.locator('.conversation__messages .bubble').count()
    await page.waitForTimeout(2600)
    const afterCount = await page.locator('.conversation__messages .bubble').count()
    if (afterCount > beforeCount) {
      addResult('Auto reply appears', 'passed', `before=${beforeCount}, after=${afterCount}`)
    } else {
      addResult('Auto reply appears', 'failed', `before=${beforeCount}, after=${afterCount}`)
    }

    // Overflow/scroll smoke check
    for (let i = 0; i < 12; i += 1) {
      await input.fill(`scroll-test-${runId}-${i}`)
      await page.getByRole('button', { name: 'Отправить' }).click()
    }
    await page.waitForTimeout(500)

    const scrollCheck = await page.evaluate(() => {
      const container = document.querySelector('.conversation__messages')
      if (!container) {
        return { ok: false, reason: 'container_missing' }
      }

      const el = container
      const start = el.scrollTop
      el.scrollTop = 0
      const top = el.scrollTop
      el.scrollTop = el.scrollHeight
      const bottom = el.scrollTop

      return {
        ok: el.scrollHeight > el.clientHeight && bottom > top,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        top,
        bottom,
        start,
      }
    })

    if (scrollCheck.ok) {
      addResult('Conversation area is scrollable', 'passed', JSON.stringify(scrollCheck))
    } else {
      addResult('Conversation area is scrollable', 'failed', JSON.stringify(scrollCheck))
    }

    await context.close()
  } catch (error) {
    addResult('E2E run', 'failed', String(error))
  } finally {
    if (browser) {
      await browser.close()
    }
  }

  const failed = results.filter((r) => r.status === 'failed')
  const passed = results.filter((r) => r.status === 'passed')

  const report = {
    summary: {
      passed: passed.length,
      failed: failed.length,
      channel,
    },
    results,
  }

  console.log(JSON.stringify(report, null, 2))

  if (failed.length > 0) {
    process.exitCode = 1
  }
}

await run()
