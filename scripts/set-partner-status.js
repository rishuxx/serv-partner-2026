#!/usr/bin/env node
/**
 * Serventica Operations Tool: Verify & Transition Partner Onboarding Status
 * 
 * Usage:
 *   node scripts/set-partner-status.js <phone_number> <STATUS> [reason]
 * 
 * Available Statuses:
 *   - UNDER_REVIEW      : Application submitted, documents under review
 *   - TRAINING_REQUIRED : Documents verified, advances to Step 3 (Orientation)
 *   - APPROVED          : All checks passed, unlocks Home & Dispatch eligibility
 *   - ACTION_REQUIRED   : Documents rejected/incomplete, asks partner to update
 *   - REJECTED          : Application rejected
 * 
 * Examples:
 *   node scripts/set-partner-status.js 9876543218 TRAINING_REQUIRED
 *   node scripts/set-partner-status.js 9876543218 APPROVED
 *   node scripts/set-partner-status.js 9876543218 ACTION_REQUIRED "Aadhaar photo is blurry. Please re-upload clear photo."
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://gzaihyhglxelrahoopju.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_zyuPCOht_hTBN4G3y9Kn0A_U1vxhyzA';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const VALID_STATUSES = [
  'NOT_STARTED',
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'ACTION_REQUIRED',
  'TRAINING_REQUIRED',
  'APPROVED',
  'REJECTED',
  'SUSPENDED'
];

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.log(`
Usage:
  node scripts/set-partner-status.js <phone> <STATUS> [notes]

Examples:
  node scripts/set-partner-status.js 9876543218 TRAINING_REQUIRED
  node scripts/set-partner-status.js 9876543218 APPROVED
  node scripts/set-partner-status.js 9876543218 ACTION_REQUIRED "Re-upload driving license"
`);
    process.exit(1);
  }

  const rawPhone = args[0];
  const targetStatus = args[1].toUpperCase();
  const notes = args.slice(2).join(' ') || null;

  if (!VALID_STATUSES.includes(targetStatus)) {
    console.error(`Invalid status: "${targetStatus}". Must be one of: ${VALID_STATUSES.join(', ')}`);
    process.exit(1);
  }

  const clean10 = rawPhone.replace(/\D/g, '').slice(-10);

  console.log(`Looking up partner with phone: ${clean10}...`);
  const isApproved = targetStatus === 'APPROVED';

  // Find partner
  const { data: partners, error: searchErr } = await supabase
    .from('professionals')
    .select('id, full_name, phone, is_verified, is_active, metadata')
    .or(`phone.eq.+91${clean10},phone.eq.${clean10}`)
    .limit(1);

  if (searchErr || !partners || partners.length === 0) {
    console.log(`No existing record found for ${rawPhone}. Creating professional profile in Supabase...`);
    const newRecord = {
      full_name: `Partner ${clean10.slice(-4)}`,
      phone: `+91${clean10}`,
      rating: 4.90,
      total_jobs: 0,
      is_active: isApproved,
      is_verified: isApproved,
      metadata: {
        city: 'Bengaluru',
        skills: ['srv_ac_01', 'srv_ac_02', 'srv_el_01'],
        vehicle: { type: 'TWO_WHEELER', vehicleNumber: 'KA-01-AB-1234' },
        onboarding_status: targetStatus,
        onboarded_at: new Date().toISOString(),
        ...(notes ? { action_required_notes: notes } : {}),
      },
    };

    const { data: created, error: createErr } = await supabase
      .from('professionals')
      .insert(newRecord)
      .select()
      .single();

    if (createErr) {
      console.error('Failed to create partner profile:', createErr.message);
      process.exit(1);
    }

    console.log(`
======================================================
  SUCCESSFULLY CREATED PARTNER ONBOARDING RECORD
======================================================
  Partner ID     : ${created.id}
  Partner Name   : ${created.full_name}
  Phone Number   : ${created.phone}
  Status         : ${targetStatus}
  Is Verified    : ${created.is_verified}
  Is Active      : ${created.is_active}
  Notes          : ${notes || 'None'}
======================================================
Tap "CHECK VERIFICATION STATUS" in the partner app
or reload to observe the immediate status transition!
`);
    return;
  }

  const partner = partners[0];
  console.log(`Found partner: ${partner.full_name} (${partner.id})`);

  const updatedMetadata = {
    ...(partner.metadata || {}),
    onboarding_status: targetStatus,
    updated_at: new Date().toISOString(),
  };

  if (notes) {
    if (targetStatus === 'ACTION_REQUIRED') {
      updatedMetadata.action_required_notes = notes;
    } else if (targetStatus === 'REJECTED') {
      updatedMetadata.rejection_reason = notes;
    }
  }


  const updatePayload = {
    metadata: updatedMetadata,
    is_verified: isApproved ? true : partner.is_verified,
    is_active: isApproved ? true : partner.is_active,
  };

  const { data: updated, error: updateErr } = await supabase
    .from('professionals')
    .update(updatePayload)
    .eq('id', partner.id)
    .select()
    .single();

  if (updateErr) {
    console.error('Failed to update partner:', updateErr.message);
    process.exit(1);
  }

  console.log(`
======================================================
  SUCCESSFULLY UPDATED PARTNER ONBOARDING STATUS
======================================================
  Partner ID     : ${updated.id}
  Partner Name   : ${updated.full_name}
  Phone Number   : ${updated.phone}
  Status         : ${targetStatus}
  Is Verified    : ${updated.is_verified}
  Is Active      : ${updated.is_active}
  Notes          : ${notes || 'None'}
======================================================
Tap "CHECK VERIFICATION STATUS" in the partner app
or reload to observe the immediate status transition!
`);
}

main().catch(console.error);
