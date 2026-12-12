import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { cert, initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { getDatabase, Database } from 'firebase-admin/database';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: App | undefined;
  private db: Database | undefined;

  onModuleInit() {
    try {
      this.app = getApps().length
        ? getApp()
        : initializeApp({
            credential: cert({
              projectId: process.env.FIREBASE_PROJECT_ID,
              clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
              privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            }),
            databaseURL: process.env.FIREBASE_DATABASE_URL,
          });

      this.db = getDatabase(this.app);
    } catch (error) {
      this.logger.warn(
        'Falha ao inicializar o Firebase Admin SDK. Verifique as credenciais em .env.',
        error instanceof Error ? error.message : error,
      );
    }
  }

  getDatabaseRef() {
    if (!this.db) {
      throw new Error(
        'Firebase Admin SDK não foi inicializado. Verifique as credenciais em .env.',
      );
    }

    return this.db;
  }
}
