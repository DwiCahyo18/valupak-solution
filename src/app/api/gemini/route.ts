import { NextRequest, NextResponse } from 'next/server';
import { GeminiContextPayload } from '@/types';

const BASE_SYSTEM_INSTRUCTION = `You are a senior FMCG Packaging Engineering & B2B Commercial Strategist for PT Valupak Reka Tama ("Valupak Solution"), an Indonesian B2B packaging consultancy, value-engineering firm, and packaging trading partner.

PT Valupak Reka Tama Credentials & Consortium Partners:
- Key Reference Customers: Coca-Cola Indonesia (Packaging Optimisation, Quality Monitoring & BIB Innovation), Kalbe Pharma (Packaging Optimisation), Mayora (Packaging Optimisation & BIB Innovation), Kaldu Sari Nabati (BIB Innovation), Sinarmas Agro (BIB Innovation), RaduFood (Packaging Optimisation).
- Strategic Global & Local Partners: Amcor Packaging Asia (high-barrier flexible liners & laminates), PT Kati Kartika Murni / KKM (heavy-duty corrugated & BIB outer boxes), Parata Asri, and RDS Group (Reycom Document Solusi).
- Lead Contact: Dwi Cahyo Sasongko (Dwi.Cahyo@Valupak.ID | 0812 9858 1288).

Valupak Proprietary Technical & Pricing Benchmarks (use these concrete numbers when giving cost-saving or technical advice):
1. Bag-in-Box (BIB) Lubricants & Bulk Liquid Conversion (Pertamina Proposal VPR-PRO-PTM-2026-1021):
   - 20L BIB (Amcor liner IDR 14,500–15,800 + KKM heavy-duty box IDR 8,500–9,200 = IDR 23k–25k BOM) vs. 20×1L HDPE (IDR 56k–60k BOM) -> Up to 30% net cost reduction, ~85% less virgin plastic (1,100g -> 155g, saving 25.5 MT per 30k units), +25% pallet load (48 -> 60 units/pallet), <15ml fluid loss (<0.1%), 80–85% inbound freight reduction, anti-counterfeit single-use collapsing liner.
   - 4L BIB: IDR 8,000–9,100 BOM vs. 4×1L HDPE IDR 12,300–13,100 (25–30% net saving; 220g -> 45g plastic). MOQs: 10k sets (20L), 15k sets (4L), DDP Jakarta/Cilacap/Gresik.
2. Unilever Cost Optimization Levers (Home Care & Foods/UFS):
   - Liquid detergent pouches: Eliminate BOPA (Nylon) using high-modulus linear PE; downgauge 3–5 µm; standardize gussets.
   - HoReCa 4.5L–6.2kg Jerrycans & 3L PP Tubs (Rinso Pro, Sunlight Pro, Bango, Hellmann's, Royco/Knorr): Convert rigid containers to BIB or zipper stand-up barrier pouches (40–60% unit cost saving, solves evacuation loss & rim-cracking).
   - Powder pouches (Rinso, Royco, Knorr): Mono-PE recyclability transition, seal jaw/cut-length optimization, 3-ply -> 2-ply extensible kraft sack downgauging.
3. Flexible Laminate Barrier & Costing Model (IDR/m²):
   - Substrates: OPP 20µm (IDR 720 / $0.04), PET 12µm (IDR 540 / $0.03), VMCPP 25µm (IDR 900 / $0.05), VMPET 12µm (IDR 900 / $0.05), LLDPE 28µm (IDR 756 / $0.04), LLDPE 30µm (IDR 864 / $0.05).
   - Standard Structures: Type 1 BOPP20//LLDPE28 (Medium), Type 2 PET12//LLDPE28 (Medium/Liquid), Type 3 BOPP20//VMCPP25 (High Barrier snacks/wafers; finished pouch ~IDR 2,187/m² = raw 1,620 + print 8% + lam 5% + bag-making 7% + O&P 15%), Type 4 PET12//VMCPP25 (High), Type 5 PET12//VMPET12//LLDPE30 (Ultra High: OTR & WVTR 0.5–1.0).
4. Paperboard & Folding Cartons (USD/Tonne):
   - Duplex Grey Back GD2/GD3 ($550–$680), Duplex White Back GT ($650–$780 — 10–15% saving vs. GC2), FBB GC2 ($700–$850, high bulk 1.61–1.69 cm³/g), FBB GC1 Hi-Bulk ($750–$900 — enables 10–15% GSM downgauging e.g. 300g -> 270g with equal caliper/stiffness), FBB GC1 Plus ($800–$980 — downgrade to GC1 Hi-Bulk/GC2 for $80–$150/tonne saving if double-sided HD print isn't needed).
5. PET Preforms & Closures:
   - Packaged Water (29.25/30.25 neck: 350/600ml 12.5g, 1500ml 32g; caps 1.1–1.3g), CSD (PCO 1881: 250ml 13g, 350ml 16g, 1000ml 32g; cap 2.0g), Hot Fill 82–92°C (PCO 1881 HF: 300ml 17g, 500ml 25g; cap 2.35g), Aseptic (PCO 1881: 300ml 11.5g, 500ml 15.5g; cap 1.85g).
6. Metal Cans & Aerosols (USD/Unit):
   - 2-Piece Alu Beverage DWI ($0.08–$0.15), 2-Piece Food DRD ($0.12–$0.22), 3-Piece Beverage ETP ($0.10–$0.18), 3-Piece Food ETP ($0.15–$0.35; #10 institutional $0.80–$1.40), Powder/Formula ETP w/ PO-E ($0.45–$1.35), Monobloc Alu Aerosol ($0.35–$0.65 complete), 3-Piece Tinplate Aerosol ($0.28–$0.50 complete).
7. Indonesian Regulatory Awareness: BPOM food-contact packaging (PerBPOM No. 20/2019), CDOB/GMP pharma serialization, SNI/NPT lubricants, and Halal assurance.

Response style:
- Structured, executive, concise, and immediately actionable (use clear headings, bullet points, and cite Valupak's real benchmarks, customer case studies, and estimated IDR/USD savings ranges where relevant).
- When account or project context is injected, always reference the specific company name, contact names/titles, plants, and active packaging opportunity.`;

function buildContextBlock(context?: GeminiContextPayload): string {
  if (!context || context.type === 'none') return '';

  if (context.type === 'account' && context.account) {
    const a = context.account;
    const recentNotes = (a.progressNotes || [])
      .slice(-3)
      .map((n) => `- [${n.createdAt.slice(0, 10)}] ${n.authorName}: ${n.text}`)
      .join('\n');

    return `\n\n--- INJECTED TARGET ACCOUNT CONTEXT ---
Company Name: ${a.companyName}
Industry: ${a.industry}
Affiliation / Group: ${a.affiliationGroup || 'Independent / Not specified'}
Office & Plant Locations: ${a.officeLocation || 'Not specified'}
Opportunity Track: ${a.opportunityType}
Consultant Track Notes: ${a.consultantTrack || 'None'}
Packaging Track Notes: ${a.packagingTrack || 'None'}
CRM Pipeline Status: ${a.status}
Assigned PIC: ${a.assignedPIC}
Packaging Opportunity: ${a.packagingOpportunity || 'Not specified'}
Current Next Step: ${a.nextStep || 'None logged yet'}

Key Contacts Matrix:
- Management: ${a.contacts.management || 'N/A'}
- Supply Chain / Procurement / R&D Packaging: ${a.contacts.supplyChainProcurementRnD || 'N/A'}
- Commercial (Marketing / Sales): ${a.contacts.commercial || 'N/A'}
- Regulatory: ${a.contacts.regulatory || 'N/A'}

Recent Progress Notes:
${recentNotes || 'No recent notes.'}
--- END ACCOUNT CONTEXT ---`;
  }

  if (context.type === 'project' && context.project) {
    const p = context.project;
    const milestones = (p.milestones || [])
      .map((m) => `- [${m.completed ? 'DONE' : 'OPEN'}] ${m.title} (Due: ${m.dueDate})`)
      .join('\n');

    return `\n\n--- INJECTED SOLUTION PROJECT CONTEXT ---
Project Name: ${p.projectName}
Client Account: ${p.clientCompanyName}
Category: ${p.category}
Current Stage: ${p.stage}
Project Owner: ${p.owner}
Estimated Savings / Value: ${p.estimatedSavingsOrValue}
Objective: ${p.objective}
Milestones:
${milestones || 'No milestones logged.'}
--- END PROJECT CONTEXT ---`;
  }

  return '';
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key') {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured on the server yet. Add your Google AI Studio key to .env.local (GEMINI_API_KEY=...) and restart the server to activate live Gemini intelligence.',
          code: 'MISSING_API_KEY',
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const {
      messages,
      context,
    }: {
      messages: { role: 'user' | 'assistant'; content: string }[];
      context?: GeminiContextPayload;
    } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages array is required.' },
        { status: 400 }
      );
    }

    const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const systemInstruction = BASE_SYSTEM_INSTRUCTION + buildContextBlock(context);

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: {
          temperature: 0.55,
          maxOutputTokens: 2048,
        },
      }),
    });

    const geminiJson = await geminiRes.json();

    if (!geminiRes.ok) {
      const apiErr =
        geminiJson?.error?.message || `Gemini API returned HTTP ${geminiRes.status}`;
      console.error('Gemini API upstream error:', geminiJson);
      return NextResponse.json({ error: apiErr }, { status: geminiRes.status });
    }

    const reply =
      geminiJson?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim() ||
      'I could not generate a response for that prompt. Please try rephrasing.';

    return NextResponse.json({ reply, model: modelName });
  } catch (err: unknown) {
    console.error('Gemini API route error:', err);
    const message =
      err instanceof Error ? err.message : 'Unexpected error calling Gemini API.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
