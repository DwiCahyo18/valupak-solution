/**
 * One-Time Firestore Seed Script for Valupak Solution
 * ---------------------------------------------------
 * Parses `data/Valupak Target Accounts Directory and Project.xlsx` (Sheet: "Target Accounts")
 * and imports all 48 target companies, initial authorized team whitelist, starter projects,
 * and pre-populated materials into Cloud Firestore.
 *
 * Usage:
 *   1. Place your Firebase Admin serviceAccountKey.json in the project root
 *      (or set FIREBASE_ADMIN_* env vars in .env.local).
 *   2. Run: npm run seed:accounts
 */

import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import * as dotenv from 'dotenv';
import admin from 'firebase-admin';
import {
  SEED_ACTIVITIES,
  SEED_MATERIALS,
  SEED_PROJECTS,
} from '../src/data/seedData';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

function initFirebaseAdmin() {
  if (admin.apps.length > 0) return admin.firestore();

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
      'Missing Firebase Admin credentials. Provide serviceAccountKey.json or set FIREBASE_ADMIN_* variables in .env.local.'
    );
  }

  return admin.firestore();
}

function detectPIC(nextStep: string, consultantTrack: string): string {
  const txt = `${nextStep} ${consultantTrack}`.toLowerCase();
  if (txt.includes('dwi')) return 'Dwi';
  if (txt.includes('pawan')) return 'Pawan';
  if (txt.includes('iwan')) return 'Iwan';
  if (txt.includes('ayung')) return 'Koh Ayung';
  return 'Unassigned';
}

function detectStatus(
  nextStep: string,
  consultantTrack: string,
  packagingTrack: string
): string {
  const ns = nextStep.toLowerCase();
  if (ns.includes('meeting') || ns.includes('dinner') || ns.includes('lunch')) {
    return 'Meeting Scheduled';
  }
  if (
    ns.includes('continue') ||
    ns.includes('chasing') ||
    ns.includes('connect') ||
    ns.includes('email') ||
    ns.includes('draft') ||
    ns.includes('discuss') ||
    ns.includes('send')
  ) {
    return 'Contacted';
  }
  if (ns.includes('review')) return 'On Hold';
  if (consultantTrack || packagingTrack) return 'Contacted';
  return 'Prospect';
}

function deriveOpportunityType(consultantTrack: string, packagingTrack: string) {
  const hasC = consultantTrack.trim().length > 0;
  const hasP = packagingTrack.trim().length > 0;
  if (hasC && hasP) return 'Both';
  if (hasP) return 'Trading';
  if (hasC) return 'Consulting';
  return 'Prospect';
}

async function seed() {
  const db = initFirebaseAdmin();
  const excelPath = path.resolve(
    process.cwd(),
    'data/Valupak Target Accounts Directory and Project.xlsx'
  );

  if (!fs.existsSync(excelPath)) {
    throw new Error(`Excel file not found at: ${excelPath}`);
  }

  console.log(`Reading workbook: ${excelPath}`);
  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames.includes('Target Accounts')
    ? 'Target Accounts'
    : workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  const headerIdx = rows.findIndex(
    (r) => Array.isArray(r) && String(r[0]).trim() === 'No'
  );
  if (headerIdx === -1) {
    throw new Error('Could not locate "No" header row in Target Accounts sheet.');
  }

  const dataRows = rows
    .slice(headerIdx + 1)
    .filter((r) => Array.isArray(r) && /^\d+$/.test(String(r[0]).trim()));

  console.log(`Found ${dataRows.length} target accounts. Seeding Firestore...`);

  const batch = db.batch();
  const nowIso = new Date().toISOString();

  let tradingCount = 0;
  let consultingCount = 0;
  let bothCount = 0;

  for (const row of dataRows) {
    const no = parseInt(String(row[0]).trim(), 10);
    const industry = String(row[1] || '').trim();
    const companyName = String(row[2] || '').trim();
    const consultantTrack = String(row[3] || '').trim();
    const packagingTrack = String(row[4] || '').trim();
    const affiliationGroup = String(row[5] || '').trim();
    const officeLocation = String(row[6] || '').trim();
    const management = String(row[7] || '').trim();
    const supplyChainProcurementRnD = String(row[8] || '').trim();
    const commercial = String(row[9] || '').trim();
    const regulatory = String(row[10] || '').trim();
    const packagingOpportunity = String(row[11] || '').trim();
    const nextStep = String(row[12] || '').trim();

    if (packagingTrack) tradingCount++;
    if (consultantTrack) consultingCount++;
    if (packagingTrack && consultantTrack) bothCount++;

    const assignedPIC = detectPIC(nextStep, consultantTrack);
    const status = detectStatus(nextStep, consultantTrack, packagingTrack);
    const opportunityType = deriveOpportunityType(consultantTrack, packagingTrack);

    const docId = `acc-${String(no).padStart(2, '0')}`;
    const docRef = db.collection('accounts').doc(docId);

    batch.set(
      docRef,
      {
        id: docId,
        no,
        companyName,
        industry,
        affiliationGroup,
        officeLocation,
        consultantTrack,
        packagingTrack,
        opportunityType,
        contacts: {
          management,
          supplyChainProcurementRnD,
          commercial,
          regulatory,
        },
        packagingOpportunity,
        nextStep,
        status,
        assignedPIC,
        progressNotes: nextStep
          ? [
              {
                id: `note-${no}-1`,
                text: `Initial pipeline action imported from Nov 2026 directory: ${nextStep}`,
                authorName: assignedPIC !== 'Unassigned' ? assignedPIC : 'Valupak Team',
                authorEmail: `${(assignedPIC !== 'Unassigned' ? assignedPIC : 'strategy')
                  .toLowerCase()
                  .replace(/\s+/g, '.')}@valupak.co.id`,
                createdAt: nowIso,
              },
            ]
          : [],
        updatedAt: nowIso,
        updatedBy: {
          name: process.env.SEED_ADMIN_NAME || 'Dwi Handayani',
          email: process.env.SEED_ADMIN_EMAIL || 'dwi@valupak.co.id',
        },
      },
      { merge: true }
    );
  }

  // Seed initial authorized_users whitelist (Phase 2 schema: admin / advisor / member)
  const seedAdminEmail = (
    process.env.BOOTSTRAP_ADMIN_EMAIL ||
    process.env.SEED_ADMIN_EMAIL ||
    'dwi.cahyo@valupak.id'
  ).toLowerCase();
  const seedAdminName =
    process.env.BOOTSTRAP_ADMIN_NAME ||
    process.env.SEED_ADMIN_NAME ||
    'Dwi Cahyo Sasongko';
  const nowTs = admin.firestore.Timestamp.now();

  const initialUsers = [
    {
      email: 'danggoro18@gmail.com',
      name: seedAdminName,
      role: 'admin',
      title: 'Managing Partner & Packaging Strategist',
      active: true,
      addedBy: 'seed-script',
      createdAt: nowTs,
      lastLoginAt: null,
    },
    {
      email: seedAdminEmail,
      name: seedAdminName,
      role: 'admin',
      title: 'Managing Partner & Packaging Strategist',
      active: true,
      addedBy: 'seed-script',
      createdAt: nowTs,
      lastLoginAt: null,
    },
    {
      email: 'setiawan@suwargo.com',
      name: 'Setiawan Soewargono',
      role: 'advisor',
      title: 'Strategic Advisor',
      active: true,
      addedBy: 'danggoro18@gmail.com',
      createdAt: nowTs,
      lastLoginAt: null,
    },
    {
      email: 'hellopawanhere@gmail.com',
      name: 'Pawan Sud',
      role: 'advisor',
      title: 'Strategic Advisor',
      active: true,
      addedBy: 'danggoro18@gmail.com',
      createdAt: nowTs,
      lastLoginAt: null,
    },
    {
      email: 'arifiyansa@gmail.com',
      name: 'Arifiyansa',
      role: 'member',
      title: 'Valupak Team',
      active: true,
      addedBy: 'danggoro18@gmail.com',
      createdAt: nowTs,
      lastLoginAt: null,
    },
  ];

  for (const user of initialUsers) {
    batch.set(db.collection('authorized_users').doc(user.email), user, {
      merge: true,
    });
  }

  // Seed Solution Projects (Pertamina BIB, Unilever 17-SKU, Paragon, etc.)
  for (const proj of SEED_PROJECTS) {
    batch.set(db.collection('projects').doc(proj.id), proj, { merge: true });
  }

  // Seed Materials Library (Pertamina 8-slide deck, Proposal DOCX, Unilever Matrix, 4 Benchmarks, Company Profile)
  for (const mat of SEED_MATERIALS) {
    batch.set(db.collection('materials').doc(mat.id), mat, { merge: true });
  }

  // Seed Initial Activity Logs
  for (const act of SEED_ACTIVITIES) {
    batch.set(db.collection('activity_logs').doc(act.id), act, { merge: true });
  }

  await batch.commit();

  console.log('Seed completed successfully!');
  console.log(
    `Summary -> Accounts: ${dataRows.length} (Trading: ${tradingCount} | Consulting: ${consultingCount} | Dual: ${bothCount}) | Projects: ${SEED_PROJECTS.length} | Materials: ${SEED_MATERIALS.length}`
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
