import { Router } from 'express';
import { prisma } from '@propertysphere/database';
import { uploadDocumentMetaSchema, UserRole } from '@propertysphere/shared';
import {
  createShortLivedSignedUrl,
  generateStorageKey,
  verifySignedUrlSignature,
  verifyStorageFileConstraints,
} from '../../integrations/storage.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertDocumentAccess } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const documentsRouter = Router();

documentsRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role !== UserRole.ADMIN) {
      where.OR = [
        { uploadedById: req.user!.id },
        { lease: { tenantId: req.user!.id } },
        { application: { applicantId: req.user!.id } },
        { property: { owners: { some: { ownerId: req.user!.id } } } },
      ];
    }

    const docs = await prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, docs);
  } catch (err) {
    return next(err);
  }
});

documentsRouter.post('/', authenticate, requirePermission('document:upload'), validateBody(uploadDocumentMetaSchema), async (req, res, next) => {
  try {
    const check = verifyStorageFileConstraints(req.body.mimeType, req.body.sizeBytes);
    if (!check.valid) {
      throw new AppError(400, 'INVALID_FILE_CONSTRAINTS', check.reason ?? 'Invalid file.');
    }

    const storageKey = generateStorageKey(req.body.documentType, req.body.fileName);
    const doc = await prisma.document.create({
      data: {
        ...req.body,
        uploadedById: req.user!.id,
        storageKey,
      },
    });
    return sendSuccess(res, doc, 201);
  } catch (err) {
    return next(err);
  }
});

documentsRouter.get('/:id/signed-url', authenticate, requirePermission('document:read:authorized'), async (req, res, next) => {
  try {
    const doc = await assertDocumentAccess(req.user!, String(req.params.id));
    const signed = createShortLivedSignedUrl(doc.id, doc.storageKey, 300);
    return sendSuccess(res, { documentId: doc.id, fileName: doc.fileName, ...signed });
  } catch (err) {
    return next(err);
  }
});

documentsRouter.get('/:id/download', async (req, res, next) => {
  try {
    const expires = Number(req.query.expires ?? 0);
    const sig = typeof req.query.sig === 'string' ? req.query.sig : '';
    const doc = await prisma.document.findUnique({ where: { id: String(req.params.id) } });
    if (!doc) throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');

    if (!verifySignedUrlSignature(doc.id, doc.storageKey, expires, sig)) {
      throw new AppError(403, 'INVALID_OR_EXPIRED_SIGNED_URL', 'Signed download link is invalid or expired.');
    }

    return sendSuccess(res, {
      documentId: doc.id,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      storageKey: doc.storageKey,
      notice: 'Sandbox private document download verified via HMAC signature.',
    });
  } catch (err) {
    return next(err);
  }
});
