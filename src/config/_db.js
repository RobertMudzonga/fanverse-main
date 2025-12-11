/**
 * Database Export
 * Re-exports db from _firebaseConfig to maintain backward compatibility
 * Use db from _firebaseConfig directly in new code
 */

// Re-export db from the main Firebase config to ensure single instance
export { db } from './_firebaseConfig';