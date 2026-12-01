/**
 * Initial Admin & Authorized Team Bootstrap Script (Phase 2 Security)
 * -------------------------------------------------------------------
 * Seeds the Firestore `authorized_users` collection (document ID = lowercase email)
 * with the exact 5 authorized PT Valupak Reka Tama accounts.
 *
 * Pass `--prune` to also remove any documents in `authorized_users` not in this list.
 *
 * Usage:
 *   npm run bootstrap:admin
 *   npx tsx scripts/bootstrapAdmin.ts --prune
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
    email: 'danggoro18@gmail.com',
    name: PRIMARY_ADMIN_NAME,
    role: 'admin',
    title: 'Managing Partner & Packaging Strategist',
    active: true,
  },
  {
    email: PRIMARY_ADMIN_EMAIL,
    name: PRIMARY_ADMIN_NAME,
    role: 'admin',
    title: 'Managing Partner & Packaging Strategist',
    active: true,
  },
  {
    email: 'setiawan@suwargo.com',
    name: 'Setiawan Soewargono',
    role: 'advisor',
    title: 'Strategic Advisor',
    active: true,
  },
  {
    email: 'hellopawanhere@gmail.com',
    name: 'Pawan Sud',
    role: 'advisor',
    title: 'Strategic Advisor',
    active: true,
  },
  {
    email: 'arifiyansa@gmail.com',
    name: 'Arifiyansa',
    role: 'member',
    title: 'Valupak Team',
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
      return;
    }
    console.warn(`  ↳ Could not sync custom claims for ${member.email}:`, code || err);
  }
}

async function bootstrap() {
  initAdmin();
  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();
  const shouldPrune = process.argv.includes('--prune');

  console.log('Syncing PT Valupak Reka Tama authorized_users whitelist (5 authorized accounts)...\n');

  const allowedEmails = new Set(INITIAL_WHITELIST.map((m) => m.email.toLowerCase()));
  const batch = db.batch();

  // Remove any accounts not in the 5-user whitelist when --prune is passed
  if (shouldPrune) {
    const allDocs = await db.collection('authorized_users').get();
    for (const snap of allDocs.docs) {
      if (!allowedEmails.has(snap.id.toLowerCase())) {
        batch.delete(snap.ref);
        console.log(`• Removing unauthorized/old user:   ${snap.id}`);
      }
    }
  }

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
      console.log(`• Keeping/updating whitelist user:  ${normalizedEmail} (${member.name} — ${member.role})`);
    } else {
      batch.set(docRef, {
        email: normalizedEmail,
        name: member.name,
        role: member.role,
        title: member.title,
        active: member.active,
        addedBy: 'danggoro18@gmail.com',
        createdAt: now,
        lastLoginAt: null,
      });
      console.log(`• Adding whitelist user:            ${normalizedEmail} (${member.name} — ${member.role})`);
    }
  }

  await batch.commit();

  for (const member of INITIAL_WHITELIST) {
    await syncCustomClaimsIfRegistered(member);
  }

  const finalSnap = await db.collection('authorized_users').get();
  console.log(
    `\nWhitelist sync complete! Active authorized_users in Firestore (${finalSnap.size}):`
  );
  finalSnap.docs.forEach((d) => {
    const data = d.data();
    console.log(`  - ${d.id} | ${data.name} | role=${data.role} | active=${data.active}`);
  });
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
