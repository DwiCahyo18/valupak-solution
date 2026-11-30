/**
 * Initial Admin & Core Team Bootstrap Script (Phase 2 Security)
 * -------------------------------------------------------------
 * Seeds the Firestore `authorized_users` collection (document ID = lowercase email)
 * with the initial administrator (`dwi.cahyo@valupak.id`) and core PT Valupak Reka Tama
 * team/advisor placeholders so first login works immediately without lockout.
 *
 * Also optionally syncs Firebase Auth Custom Claims (`{ role, active }`) for any user
 * who already exists in Firebase Auth (useful for strict Storage rules enforcement).
 *
 * Usage:
 *   1. Place `serviceAccountKey.json` in the project root (or set FIREBASE_ADMIN_* in `.env.local`).
 *   2. Run: npm run bootstrap:admin
 */

import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import admin from 'firebase-admin';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

function initAdmin() {
  if (admin.apps.length > 0) return;

  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './serviceAccountKey.json';
  const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);

  if (fs.existsSync(resolvedPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf-8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } else if (
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY
  ) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  } else {
    throw new Error(
      'Missing Firebase Admin SDK credentials. Place serviceAccountKey.json in the project root or set FIREBASE_ADMIN_* env vars in .env.local.'
    );
  }
}

interface BootstrapMember {
  email: string;
  name: string;
  role: 'admin' | 'advisor' | 'member';
  title: string;
  active: boolean;
}

const PRIMARY_ADMIN_EMAIL = (
  process.env.BOOTSTRAP_ADMIN_EMAIL || 'dwi.cahyo@valupak.id'
).toLowerCase();
const PRIMARY_ADMIN_NAME =
  process.env.BOOTSTRAP_ADMIN_NAME || 'Dwi Cahyo Sasongko';

const INITIAL_WHITELIST: BootstrapMember[] = [
  {
    email: PRIMARY_ADMIN_EMAIL,
    name: PRIMARY_ADMIN_NAME,
    role: 'admin',
    title: 'Managing Partner & Packaging Strategist',
    active: true,
  },
  {
    email: 'danggoro18@gmail.com',
    name: PRIMARY_ADMIN_NAME,
    role: 'admin',
    title: 'Managing Partner (Google Admin)',
    active: true,
  },
  {
    email: 'pawan@valupak.id',
    name: 'Pawan Kumar',
    role: 'advisor',
    title: 'Strategic Advisor',
    active: true,
  },
  {
    email: 'iwan@valupak.id',
    name: 'Iwan Setiawan',
    role: 'advisor',
    title: 'Strategic Advisor',
    active: true,
  },
  {
    email: 'ayung@valupak.id',
    name: 'Koh Ayung',
    role: 'advisor',
    title: 'Principal FMCG Advisor',
    active: true,
  },
  {
    email: 'rina@valupak.id',
    name: 'Rina Kusuma',
    role: 'member',
    title: 'Packaging Sourcing Specialist',
    active: true,
  },
  {
    email: 'budi@valupak.id',
    name: 'Budi Santoso',
    role: 'member',
    title: 'Technical Line Engineer',
    active: true,
  },
];

async function syncCustomClaimsIfRegistered(member: BootstrapMember) {
  try {
    const authUser = await admin.auth().getUserByEmail(member.email);
    await admin.auth().setCustomUserClaims(authUser.uid, {
      role: member.role,
      active: member.active,
    });
    console.log(`  ↳ Synced Auth custom claims for ${member.email} (role=${member.role})`);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/user-not-found') {
      // Expected for users who haven't logged in with Google/Email yet
      return;
    }
    console.warn(`  ↳ Could not sync custom claims for ${member.email}:`, code || err);
  }
}

async function bootstrap() {
  initAdmin();
  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();

  console.log('Bootstrapping PT Valupak Reka Tama authorized_users whitelist...\n');

  const batch = db.batch();

  for (const member of INITIAL_WHITELIST) {
    const normalizedEmail = member.email.toLowerCase();
    const docRef = db.collection('authorized_users').doc(normalizedEmail);
    const existing = await docRef.get();

    if (existing.exists) {
      batch.set(
        docRef,
        {
          email: normalizedEmail,
          name: member.name,
          role: member.role,
          title: member.title,
          active: member.active,
        },
        { merge: true }
      );
      console.log(`• Updating existing whitelist user: ${normalizedEmail} (${member.role})`);
    } else {
      batch.set(docRef, {
        email: normalizedEmail,
        name: member.name,
        role: member.role,
        title: member.title,
        active: member.active,
        addedBy: normalizedEmail === PRIMARY_ADMIN_EMAIL ? 'bootstrap-script' : PRIMARY_ADMIN_EMAIL,
        createdAt: now,
        lastLoginAt: null,
      });
      console.log(`• Creating whitelist user:          ${normalizedEmail} (${member.role})`);
    }
  }

  await batch.commit();

  // Attempt optional Firebase Auth custom claims sync for any already-registered accounts
  for (const member of INITIAL_WHITELIST) {
    await syncCustomClaimsIfRegistered(member);
  }

  console.log(
    `\nBootstrap complete! ${INITIAL_WHITELIST.length} authorized users ready in Firestore.`
  );
  console.log(`Primary Admin: ${PRIMARY_ADMIN_EMAIL} (${PRIMARY_ADMIN_NAME})`);
  console.log('Next step: deploy security rules via `firebase deploy --only firestore:rules,storage`');
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
