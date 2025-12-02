#!/usr/bin/env python3
"""
Debug Trash System - Find out why it's not working
"""

import sqlite3
import os

print("=" * 70)
print("TRASH SYSTEM DEBUG")
print("=" * 70)

if not os.path.exists('synaapz.db'):
    print("\n❌ ERROR: synaapz.db not found!")
    print("Run this script from the same directory as synaapz.db")
    exit(1)

conn = sqlite3.connect('synaapz.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

print("\n1. CHECKING TASKS TABLE SCHEMA...")
print("-" * 70)
cursor.execute("PRAGMA table_info(tasks)")
columns = cursor.fetchall()

print(f"Found {len(columns)} columns:")
for col in columns:
    print(f"  - {col['name']}: {col['type']} (default: {col['dflt_value']})")

has_is_deleted = any(col['name'] == 'is_deleted' for col in columns)

if has_is_deleted:
    print("\n✅ is_deleted column EXISTS")
else:
    print("\n❌ is_deleted column MISSING!")
    print("\nFIX: Run one of these:")
    print("  1. python app.py (auto-migration)")
    print("  2. python MIGRATE_DATABASE.py")
    print("  3. Delete synaapz.db and run: python app.py")
    conn.close()
    exit(1)

print("\n2. CHECKING TASK DATA...")
print("-" * 70)

# Total tasks
cursor.execute("SELECT COUNT(*) as count FROM tasks")
total = cursor.fetchone()['count']
print(f"Total tasks in database: {total}")

# Active tasks (not deleted, not archived)
cursor.execute("SELECT COUNT(*) as count FROM tasks WHERE is_deleted = 0 AND is_archived = 0")
active = cursor.fetchone()['count']
print(f"Active tasks: {active}")

# Deleted tasks (in trash)
cursor.execute("SELECT COUNT(*) as count FROM tasks WHERE is_deleted = 1")
deleted = cursor.fetchone()['count']
print(f"Deleted tasks (should appear in Trash): {deleted}")

# Archived tasks
cursor.execute("SELECT COUNT(*) as count FROM tasks WHERE is_archived = 1")
archived = cursor.fetchone()['count']
print(f"Archived tasks: {archived}")

if deleted > 0:
    print("\n3. DELETED TASKS DETAILS:")
    print("-" * 70)
    cursor.execute("SELECT id, title, status_name, is_deleted FROM tasks WHERE is_deleted = 1 LIMIT 10")
    for task in cursor.fetchall():
        print(f"  ID {task['id']}: {task['title']} (status: {task['status_name']}, is_deleted: {task['is_deleted']})")
else:
    print("\n⚠️  NO DELETED TASKS FOUND!")
    print("\nThis means:")
    print("  1. You haven't deleted any tasks yet, OR")
    print("  2. Tasks were deleted BEFORE is_deleted column was added")
    print("\nTO TEST TRASH:")
    print("  1. Open app: http://127.0.0.1:5000")
    print("  2. Go to Tasks page")
    print("  3. Click the trash icon on ANY task")
    print("  4. Go to Trash page")
    print("  5. The deleted task should appear!")

print("\n4. TESTING API ENDPOINT...")
print("-" * 70)
cursor.execute("SELECT * FROM tasks WHERE is_deleted = 1")
trash_tasks = cursor.fetchall()
print(f"Tasks with is_deleted = 1: {len(trash_tasks)}")

if len(trash_tasks) > 0:
    print("\n✅ Database has deleted tasks!")
    print("   If Trash page is empty, it's a FRONTEND issue")
    print("\n   Check browser console (F12) for errors:")
    print("   - Look for 'Trash tasks received: X'")
    print("   - Look for any red errors")
else:
    print("\n⚠️  No tasks in trash")
    print("   Delete a task to test!")

print("\n5. CHECKING DELETE FUNCTION...")
print("-" * 70)

# Check if there are tasks we can test with
cursor.execute("SELECT id, title FROM tasks WHERE is_deleted = 0 LIMIT 1")
test_task = cursor.fetchone()

if test_task:
    print(f"Found task for testing: #{test_task['id']} - {test_task['title']}")
    print("\nTO MANUALLY TEST DELETE:")
    print(f"  Run this SQL: UPDATE tasks SET is_deleted = 1 WHERE id = {test_task['id']};")
    print(f"  Then refresh Trash page")
else:
    print("No active tasks found to test with")

print("\n6. SIMULATING TRASH PAGE API CALL...")
print("-" * 70)
print("API endpoint: GET /api/tasks?include_deleted=true")
print("SQL query: SELECT * FROM tasks WHERE is_deleted = 1")

cursor.execute("SELECT id, title, status_name, priority_name FROM tasks WHERE is_deleted = 1")
api_result = cursor.fetchall()

print(f"\nAPI would return {len(api_result)} tasks:")
if len(api_result) > 0:
    for task in api_result:
        print(f"  - ID {task['id']}: {task['title']}")
else:
    print("  (empty array)")

conn.close()

print("\n" + "=" * 70)
print("DIAGNOSIS:")
print("=" * 70)

if not has_is_deleted:
    print("❌ PROBLEM: is_deleted column missing")
    print("   FIX: Run migration")
elif deleted == 0:
    print("⚠️  PROBLEM: No deleted tasks in database")
    print("   FIX: Delete a task in the app, then check trash")
else:
    print("✅ Database looks correct!")
    print("   If trash page still empty, check:")
    print("   1. Browser console for JavaScript errors")
    print("   2. Is app.py running?")
    print("   3. Try hard refresh (Ctrl+Shift+R)")

print("\n" + "=" * 70)
print("NEXT STEPS:")
print("=" * 70)
print("""
1. Make sure app is running: python app.py
2. Open browser: http://127.0.0.1:5000
3. Open browser console: F12 → Console tab
4. Go to Tasks page
5. Delete ANY task (click trash icon)
6. Go to Trash page
7. Check console for:
   - "Loading trash page..."
   - "Trash API response status: 200"
   - "Trash tasks received: X [...]"
8. If you see errors, report them!
""")
