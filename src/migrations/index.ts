import * as migration_20260930_181743_initial from './20260930_181743_initial';
import * as migration_20260930_185348_email_otp_auth from './20260930_185348_email_otp_auth';
import * as migration_20261001_144024_localize_changelog from './20261001_144024_localize_changelog';
import * as migration_20261020_095132_media_blob_fields from './20261020_095132_media_blob_fields';
import * as migration_20261209_234654_add_entries from './20261209_234654_add_entries';
import * as migration_20261210_000826_add_sources from './20261210_000826_add_sources';
import * as migration_20261210_191921_remove_changelog from './20261210_191921_remove_changelog';
import * as migration_20261210_193510_add_candidates from './20261210_193510_add_candidates';
import * as migration_20261210_194207_add_candidate_triage from './20261210_194207_add_candidate_triage';
import * as migration_20261210_195157_add_digests from './20261210_195157_add_digests';

export const migrations = [
  {
    up: migration_20260930_181743_initial.up,
    down: migration_20260930_181743_initial.down,
    name: '20260930_181743_initial',
  },
  {
    up: migration_20260930_185348_email_otp_auth.up,
    down: migration_20260930_185348_email_otp_auth.down,
    name: '20260930_185348_email_otp_auth',
  },
  {
    up: migration_20261001_144024_localize_changelog.up,
    down: migration_20261001_144024_localize_changelog.down,
    name: '20261001_144024_localize_changelog',
  },
  {
    up: migration_20261020_095132_media_blob_fields.up,
    down: migration_20261020_095132_media_blob_fields.down,
    name: '20261020_095132_media_blob_fields',
  },
  {
    up: migration_20261209_234654_add_entries.up,
    down: migration_20261209_234654_add_entries.down,
    name: '20261209_234654_add_entries',
  },
  {
    up: migration_20261210_000826_add_sources.up,
    down: migration_20261210_000826_add_sources.down,
    name: '20261210_000826_add_sources',
  },
  {
    up: migration_20261210_191921_remove_changelog.up,
    down: migration_20261210_191921_remove_changelog.down,
    name: '20261210_191921_remove_changelog',
  },
  {
    up: migration_20261210_193510_add_candidates.up,
    down: migration_20261210_193510_add_candidates.down,
    name: '20261210_193510_add_candidates',
  },
  {
    up: migration_20261210_194207_add_candidate_triage.up,
    down: migration_20261210_194207_add_candidate_triage.down,
    name: '20261210_194207_add_candidate_triage',
  },
  {
    up: migration_20261210_195157_add_digests.up,
    down: migration_20261210_195157_add_digests.down,
    name: '20261210_195157_add_digests'
  },
];
