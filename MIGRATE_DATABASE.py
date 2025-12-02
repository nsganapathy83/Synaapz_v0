#!/usr/bin/env python3
"""
Synaapz v2.9.2 - Database Migration Script
This script adds the is_deleted column to existing databases
"""

import sqlite3
import os
import sys

print("=" * 70)
print("SYNAAPZ v2.9.2 - DATABASE MIGRATION")
print("=" * 70)

# Check if database exists
if not os.path.exists('synaapz.db'):
    print("\n❌ ERROR: synaapz.db not found in current directory!")
    print("\nPlease run this script from the same directory as your synaapz.db file.")
    print("Usage: python MIGRATE_DATABASE.py")
    sys.exit(1)

print("\n✅ Found synaapz.db")

# Backup database first
print("\n📦 Creating backup: synaapz.db.backup...")
try:
    import shutil
    shutil.copy2('synaapz.db', 'synaapz.db.backup')
    print("✅ Backup created successfully!")
except Exception as e:
    print(f"❌ Failed to create backup: {e}")
    print("\nContinue anyway? (y/N): ", end='')
    response = input().strip().lower()
    if response != 'y':
        print("Aborted.")
        sys.exit(1)

# Connect to database
print("\n🔌 Connecting to database...")
try:
    conn = sqlite3.connect('synaapz.db')
    cursor = conn.cursor()
    print("✅ Connected!")
except Exception as e:
    print(f"❌ Connection failed: {e}")
    sys.exit(1)

# Check current schema
print("\n🔍 Checking tasks table schema...")
cursor.execute("PRAGMA table_info(tasks)")
columns = {col[1]: col[2] for col in cursor.fetchall()}

print(f"   Found {len(columns)} columns in tasks table")

# Check for is_deleted column
if 'is_deleted' in columns:
    print("\n✅ is_deleted column ALREADY EXISTS!")
    print("   No migration needed. Your database is up to date.")
    conn.close()
    sys.exit(0)

print("\n⚠️  is_deleted column MISSING - migration needed")

# Perform migration
print("\n🔧 Adding is_deleted column to tasks table...")
try:
    cursor.execute("ALTER TABLE tasks ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0")
    conn.commit()
    print("✅ Column added successfully!")
except Exception as e:
    print(f"❌ Migration failed: {e}")
    conn.rollback()
    conn.close()
    sys.exit(1)

# Verify migration
print("\n✓ Verifying migration...")
cursor.execute("PRAGMA table_info(tasks)")
columns_after = [col[1] for col in cursor.fetchall()]

if 'is_deleted' in columns_after:
    print("✅ Verification successful! is_deleted column is present.")
else:
    print("❌ Verification failed! Column not found after migration.")
    conn.close()
    sys.exit(1)

# Check data
print("\n📊 Checking task data...")
cursor.execute("SELECT COUNT(*) FROM tasks")
total_tasks = cursor.fetchone()[0]
print(f"   Total tasks in database: {total_tasks}")

cursor.execute("SELECT COUNT(*) FROM tasks WHERE is_deleted = 0")
active_tasks = cursor.fetchone()[0]
print(f"   Active tasks (not deleted): {active_tasks}")

cursor.execute("SELECT COUNT(*) FROM tasks WHERE is_deleted = 1")
deleted_tasks = cursor.fetchone()[0]
print(f"   Deleted tasks (in trash): {deleted_tasks}")

conn.close()

print("\n" + "=" * 70)
print("MIGRATION COMPLETE!")
print("=" * 70)
print("""
✅ All tasks now have is_deleted = 0 (not deleted)
✅ Trash system is ready to use
✅ You can now:
   1. Delete tasks → They go to trash (is_deleted = 1)
   2. View trash → See all deleted tasks
   3. Restore tasks → is_deleted = 0
   4. Delete forever → Permanent removal

Next steps:
1. Start the app: python app.py
2. Go to Tasks page
3. Delete a task
4. Go to Trash page
5. See your deleted task there!

If you have any issues, restore from backup:
  cp synaapz.db.backup synaapz.db
""")
