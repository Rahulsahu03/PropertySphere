import { prisma } from '@propertysphere/database';
import { log } from '../lib/logger.js';

export async function dispatchNotification(params: {
  userId: string;
  title: string;
  body: string;
  channel?: 'IN_APP' | 'EMAIL_SANDBOX';
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      body: params.body,
      channel: params.channel ?? 'IN_APP',
    },
  });

  if (params.channel === 'EMAIL_SANDBOX') {
    log('info', 'Sandbox email dispatched', {
      notificationId: notification.id,
      userId: params.userId,
      title: params.title,
      provider: 'EMAIL_SANDBOX',
    });
  }

  return notification;
}
