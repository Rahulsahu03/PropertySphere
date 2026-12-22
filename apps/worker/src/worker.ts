import 'dotenv/config';
import { Queue, Worker, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaClient, RentScheduleStatus } from '@prisma/client';

const prisma = new PrismaClient();

const REDIS_URL = process.env.REDIS_URL;
const QUEUE_NAME = 'propertysphere-jobs';

export async function processOverdueRentSweep() {
  const now = new Date();
  const result = await prisma.rentSchedule.updateMany({
    where: {
      status: { in: [RentScheduleStatus.DUE, RentScheduleStatus.UPCOMING] },
      dueDate: { lt: now },
    },
    data: { status: RentScheduleStatus.OVERDUE },
  });
  return { markedOverdue: result.count };
}

export async function startWorker() {
  if (!REDIS_URL) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        message: 'REDIS_URL not configured; running in-process PostgreSQL overdue-rent sweep fallback.',
      })
    );
    await processOverdueRentSweep();
    const timer = setInterval(() => {
      void processOverdueRentSweep().catch((err) => {
        console.error(JSON.stringify({ level: 'error', event: 'sweep_failed', error: String(err) }));
      });
    }, 60 * 60 * 1000);

    const shutdownFallback = async () => {
      clearInterval(timer);
      await prisma.$disconnect();
      process.exit(0);
    };
    process.on('SIGTERM', () => void shutdownFallback());
    process.on('SIGINT', () => void shutdownFallback());
    return;
  }

  const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
  const queue = new Queue(QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  });

  // Idempotent repeatable job: hourly overdue rent sweep
  await queue.add(
    'overdue-rent-sweep',
    {},
    { jobId: 'hourly-overdue-rent-sweep', repeat: { every: 60 * 60 * 1000 } }
  );

  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      if (job.name === 'overdue-rent-sweep') {
        const res = await processOverdueRentSweep();
        console.log(JSON.stringify({ level: 'info', job: job.name, ...res }));
        return res;
      }
      if (job.name === 'send-notification') {
        const { userId, title, body } = job.data as { userId: string; title: string; body: string };
        await prisma.notification.create({
          data: { userId, title, body, channel: 'EMAIL_SANDBOX' },
        });
        return { sent: true };
      }
      return { skipped: true };
    },
    { connection, concurrency: 5 }
  );

  worker.on('failed', (job, err) => {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'job_failed',
        jobId: job?.id,
        jobName: job?.name,
        attemptsMade: job?.attemptsMade,
        error: err.message,
      })
    );
  });

  const shutdown = async () => {
    await worker.close();
    await queue.close();
    await connection.quit();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
  console.log('PropertySphere BullMQ worker started.');
}

if (process.env.NODE_ENV !== 'test') {
  void startWorker();
}
