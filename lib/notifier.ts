import notifier from 'node-notifier';
import nodemailer from 'nodemailer';
import path from 'path';

export interface AlertInfo {
  ticker: string;
  name: string | null;
  current_pe: number;
  target_pe: number;
  direction: 'below' | 'above';
}

// Mac 系統通知（常駐，不需要瀏覽器開著）
export function sendMacNotification(alert: AlertInfo) {
  const label = alert.direction === 'below' ? '≤' : '≥';
  notifier.notify({
    title: `📊 本益比達標：${alert.ticker} ${alert.name ?? ''}`,
    message: `目前 PE ${alert.current_pe.toFixed(2)} ${label} 目標 ${alert.target_pe}`,
    sound: true,          // Mac 系統音效
    wait: false,
    icon: path.join(process.cwd(), 'public', 'favicon.ico'),
  });
}

// 寄信（Gmail）
export async function sendEmail(alert: AlertInfo) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const to = process.env.ALERT_TO_EMAIL;

  if (!user || !pass || !to || user === 'your_email@gmail.com') return;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });

  const label = alert.direction === 'below' ? '≤' : '≥';
  const subject = `📊 本益比提醒：${alert.ticker} ${alert.name ?? ''}`;
  const text = [
    `【本益比達標通知】`,
    ``,
    `股票：${alert.ticker} ${alert.name ?? ''}`,
    `目前本益比：${alert.current_pe.toFixed(2)}`,
    `目標本益比：${label} ${alert.target_pe}`,
    ``,
    `—— PE 追蹤工具`,
  ].join('\n');

  await transporter.sendMail({ from: user, to, subject, text });
}

// 統一發送所有通知
export async function sendAllNotifications(alert: AlertInfo) {
  sendMacNotification(alert);           // Mac 通知（同步，不等）
  await sendEmail(alert).catch(err =>   // Email（非同步，失敗不影響主流程）
    console.error('[email error]', err.message)
  );
}
