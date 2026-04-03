import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:4173'
const outDir = path.resolve('qa', 'screenshots')
const runId = Date.now()
const email = `visual_${runId}@example.com`
const fullName = `Visual User ${runId}`
const nickname = `visual_${runId}`
const password = 'Passw0rd!'

const states = []

const recordMetrics = async (page, name) => {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement
    const body = document.body
    const conv = document.querySelector('.conversation__messages')

    const horizontalOverflow =
      Math.max(doc.scrollWidth, body.scrollWidth) > Math.max(doc.clientWidth, body.clientWidth)

    const verticalOverflow =
      Math.max(doc.scrollHeight, body.scrollHeight) > Math.max(doc.clientHeight, body.clientHeight)

    let conversationScrollable = null
    if (conv) {
      const element = conv
      conversationScrollable = {
        scrollHeight: element.scrollHeight,
        clientHeight: element.clientHeight,
        isScrollable: element.scrollHeight > element.clientHeight,
      }
    }

    return {
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      horizontalOverflow,
      verticalOverflow,
      conversationScrollable,
    }
  })

  states.push({ name, metrics })
}

const screenshot = async (page, filename) => {
  const target = path.join(outDir, filename)
  await page.screenshot({ path: target, fullPage: true })
  return target
}

const runDesktopFlow = async (browser) => {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
  })
  const page = await context.newPage()

  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  const desktopChoice = await screenshot(page, '01-choice-desktop.png')
  await recordMetrics(page, 'desktop-choice')

  await page.getByRole('button', { name: 'Регистрация' }).click()
  await page.waitForTimeout(200)
  const desktopRegister = await screenshot(page, '02-register-desktop.png')
  await recordMetrics(page, 'desktop-register')

  await page.getByLabel('Имя').fill(fullName)
  await page.getByLabel('Ник').fill(nickname)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Создать профиль' }).click()
  await page.waitForSelector('.conversation__messages')

  for (let i = 0; i < 14; i += 1) {
    await page.getByLabel('Текст сообщения').fill(`visual-desktop-${i}`)
    await page.getByRole('button', { name: 'Отправить' }).click()
  }
  await page.waitForTimeout(1000)

  const desktopChat = await screenshot(page, '03-chat-desktop.png')
  await recordMetrics(page, 'desktop-chat')

  await page.getByRole('button', { name: 'Сменить пароль' }).click()
  await page.waitForSelector('.password-modal__card')
  const desktopModal = await screenshot(page, '04-change-password-desktop.png')
  await recordMetrics(page, 'desktop-change-password')

  await context.close()
  return { desktopChoice, desktopRegister, desktopChat, desktopModal }
}

const runMobileFlow = async (browser) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()

  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  const mobileChoice = await screenshot(page, '05-choice-mobile.png')
  await recordMetrics(page, 'mobile-choice')

  await page.getByRole('button', { name: 'Регистрация' }).click()
  await page.waitForTimeout(200)
  const mobileRegister = await screenshot(page, '06-register-mobile.png')
  await recordMetrics(page, 'mobile-register')

  await page.getByLabel('Имя').fill(`Mob ${runId}`)
  await page.getByLabel('Ник').fill(`mob_${runId}`)
  await page.getByLabel('Email').fill(`mob_${runId}@example.com`)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Создать профиль' }).click()
  await page.waitForSelector('.conversation__messages')

  for (let i = 0; i < 8; i += 1) {
    await page.getByLabel('Текст сообщения').fill(`visual-mobile-${i}`)
    await page.getByRole('button', { name: 'Отправить' }).click()
  }
  await page.waitForTimeout(1000)

  const mobileChat = await screenshot(page, '07-chat-mobile.png')
  await recordMetrics(page, 'mobile-chat')

  await page.getByRole('button', { name: 'Сменить пароль' }).click()
  await page.waitForSelector('.password-modal__card')
  const mobileModal = await screenshot(page, '08-change-password-mobile.png')
  await recordMetrics(page, 'mobile-change-password')

  await context.close()
  return { mobileChoice, mobileRegister, mobileChat, mobileModal }
}

const launchBrowser = async () => {
  const channels = ['msedge', 'chrome']

  for (const channel of channels) {
    try {
      const browser = await chromium.launch({ headless: true, channel })
      return { browser, channel }
    } catch {
      // try next
    }
  }

  const browser = await chromium.launch({ headless: true })
  return { browser, channel: 'playwright-chromium' }
}

await fs.mkdir(outDir, { recursive: true })

const { browser, channel } = await launchBrowser()

let desktop
let mobile

try {
  desktop = await runDesktopFlow(browser)
  mobile = await runMobileFlow(browser)
} finally {
  await browser.close()
}

const report = {
  baseUrl,
  channel,
  screenshots: { ...desktop, ...mobile },
  states,
}

const reportPath = path.resolve('qa', 'visual-report.json')
await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8')
console.log(reportPath)
